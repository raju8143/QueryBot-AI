
import os
from google import genai
from django.db import connection
import sqlglot

import MySQLdb
from connections.models import DatabaseConnection

from connections.encryption import decrypt_password


def get_gemini_client():
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("Gemini API key is not configured.")

    return genai.Client(api_key=api_key)


def ask_gemini(question):
    client = get_gemini_client()

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=question
    )

    return response.text




def generate_sql(question, schema):
    client = get_gemini_client()

    prompt = f"""
    You are an expert MySQL query generator.

    DATABASE SCHEMA:
    {schema}

    USER QUESTION:
    {question}

    INSTRUCTIONS:
    1. Generate a MySQL SELECT query.
    2. Use only the tables and columns in the schema.
    3. Do not generate INSERT, UPDATE, DELETE or DROP queries.
    4. Do not invent table names or column names.
    5. Return only the SQL query.
    6. Do not include Markdown code blocks or explanations.

    SQL QUERY:
    """

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    return response.text.strip()




import re





def validate_sql(sql):

    from sqlglot import exp

    # Step 1: Clean SQL
    sql = sql.strip()

    sql = re.sub(
        r"^```(?:sql)?\s*",
        "",
        sql,
        flags=re.IGNORECASE
    )

    sql = re.sub(r"\s*```$", "", sql)

    # Step 2: Parse SQL
    try:
        parsed_queries = sqlglot.parse(sql, read="mysql")

    except Exception:
        raise ValueError("Invalid SQL syntax.")

    # Step 3: Allow only one SQL statement
    if len(parsed_queries) != 1 or parsed_queries[0] is None:
        raise ValueError("Only one SQL statement is allowed.")

    parsed = parsed_queries[0]

    # Step 4: Root must be SELECT
    if not isinstance(parsed, exp.Select):
        raise ValueError("Only SELECT queries are allowed.")

    # Step 5: Reject dangerous AST node types
    forbidden_nodes = {
        "Insert",
        "Update",
        "Delete",
        "Create",
        "Drop",
        "Alter",
        "TruncateTable",
        "Union",
        "Intersect",
        "Except",
        "Subquery",
        "With",
        "Into",
        "Lock",
        "Command",
    }


    # Dangerous SQL functions
    forbidden_functions = {
        "SLEEP",
        "BENCHMARK",
        "LOAD_FILE",
        "GET_LOCK",
        "RELEASE_LOCK",
        "IS_FREE_LOCK",
        "IS_USED_LOCK",
        "MASTER_POS_WAIT",
    }

    # Inspect every AST node
    for node in parsed.walk():

        node_type = type(node).__name__

        # Reject dangerous SQL operations
        if node_type in forbidden_nodes:
            raise ValueError(
                f"SQL operation '{node_type}' is not allowed."
            )

        # Reject dangerous SQL functions
        if isinstance(node, exp.Anonymous):

            function_name = node.name.upper()

            if function_name in forbidden_functions:
                raise ValueError(
                    f"SQL function '{function_name}' is not allowed."
                )


    # Step 6: Return validated SQL
    return parsed.sql(dialect="mysql")






def enforce_row_limit(sql, max_rows=100):

    # Parse the SQL query
    parsed = sqlglot.parse_one(sql, read="mysql")

    # Check whether LIMIT already exists
    limit_clause = parsed.args.get("limit")

    if limit_clause is None:

        # Add LIMIT 100
        parsed = parsed.limit(max_rows)

    else:

        # Read the existing LIMIT value
        limit_value = limit_clause.expression

        # Accept only a numeric LIMIT
        if not limit_value.is_number:
            raise ValueError("Invalid SQL LIMIT value.")

        current_limit = int(limit_value.this)

        # Reduce limits greater than 100
        if current_limit > max_rows:
            parsed = parsed.limit(max_rows)

    return parsed.sql(dialect="mysql")






def generate_safe_sql(question, schema):
    # Step 1: Generate SQL using Gemini
    generated_sql = generate_sql(question, schema)

    # Step 2: Validate generated SQL
    safe_sql = validate_sql(generated_sql)

    # Step 3: Return validated SQL
    return safe_sql





def execute_sql(sql, connection_id, user):

    # Step 1: Validate SQL
    safe_sql = validate_sql(sql)

    # Step 2: Enforce maximum 100 rows
    safe_sql = enforce_row_limit(safe_sql, max_rows=100)

    # Step 3: Get user's database connection
    db_config = DatabaseConnection.objects.get(
        id=connection_id,
        user=user
    )

    # Step 4: Connect to target MySQL database
    db = MySQLdb.connect(
        host=db_config.host,
        user=db_config.username,
        passwd=decrypt_password(db_config.password),
        db=db_config.database_name,
        port=db_config.port,
        connect_timeout=5,
        read_timeout=10,
        write_timeout=10
    )

    try:
        cursor = db.cursor()

        # Step 5: Set query execution timeout
        cursor.execute(
            "SET SESSION max_execution_time = 5000"
        )

        # Step 6: Execute safe SQL
        cursor.execute(safe_sql)

        # Step 7: Get column names
        columns = [
            column[0]
            for column in cursor.description
        ]

        # Step 8: Fetch maximum 100 rows
        rows = cursor.fetchmany(100)

        # Step 9: Convert rows into dictionaries
        results = [
            dict(zip(columns, row))
            for row in rows
        ]

        return {
            "columns": columns,
            "rows": results,
            "row_count": len(results)
        }

    finally:
        db.close()






def get_database_schema(connection_id, user):

    # Get the user's saved database connection
    db_config = DatabaseConnection.objects.get(
        id=connection_id,
        user=user
    )

    # Connect to the selected database
    db = MySQLdb.connect(
        host=db_config.host,
        user=db_config.username,
        passwd=decrypt_password(db_config.password),
        db=db_config.database_name,
        port=db_config.port,
        connect_timeout=5
    )

    try:
        cursor = db.cursor()

        # Read all table names and their columns
        cursor.execute("""
            SELECT
                TABLE_NAME,
                COLUMN_NAME,
                COLUMN_TYPE,
                IS_NULLABLE,
                COLUMN_KEY
            FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = %s
            ORDER BY TABLE_NAME, ORDINAL_POSITION
        """, (db_config.database_name,))

        rows = cursor.fetchall()

        schema = {}

        for table_name, column_name, column_type, nullable, key in rows:

            if table_name not in schema:
                schema[table_name] = []

            schema[table_name].append(
                f"{column_name} ({column_type}, "
                f"Nullable: {nullable}, Key: {key})"
            )

        # Format schema for Gemini
        schema_text = ""

        for table_name, columns in schema.items():
            schema_text += f"\nTable: {table_name}\n"
            schema_text += "Columns:\n"

            for column in columns:
                schema_text += f"- {column}\n"

        return schema_text

    finally:
        db.close()






def validate_sql_schema(sql, connection_id, user):
    import MySQLdb
    import sqlglot
    from sqlglot import exp
    from connections.models import DatabaseConnection

    # Step 1: Validate SQL safety
    safe_sql = validate_sql(sql)

    # Step 2: Get the user's database connection
    db_connection = DatabaseConnection.objects.get(
        id=connection_id,
        user=user
    )

    connection = None

    try:
        # Step 3: Connect to the selected database
        connection = MySQLdb.connect(
            host=db_connection.host,
            port=int(db_connection.port),
            user=db_connection.username,
            passwd=decrypt_password(db_connection.password),
            db=db_connection.database_name,
            connect_timeout=5
        )

        cursor = connection.cursor()

        # Step 4: Retrieve actual database tables and columns
        cursor.execute(
            """
            SELECT TABLE_NAME, COLUMN_NAME
            FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = %s
            """,
            [db_connection.database_name]
        )

        rows = cursor.fetchall()

        database_schema = {}

        for table_name, column_name in rows:
            table_name = table_name.lower()
            column_name = column_name.lower()

            if table_name not in database_schema:
                database_schema[table_name] = set()

            database_schema[table_name].add(column_name)

        # Step 5: Parse SQL
        parsed = sqlglot.parse_one(
            safe_sql,
            read="mysql"
        )

        # Step 6: Validate referenced tables
        table_aliases = {}

        for table in parsed.find_all(exp.Table):

            table_name = table.name.lower()

            # Reject cross-database references
            if table.db or table.catalog:
                raise ValueError(
                    "Cross-database table access is not allowed."
                )

            # Check whether table exists
            if table_name not in database_schema:
                raise ValueError(
                    f"Table '{table_name}' does not exist."
                )

            # Store table name and alias
            table_aliases[
                table.alias_or_name.lower()
            ] = table_name

        # Step 7: Collect SELECT column aliases
        select_aliases = {
            expression.alias.lower()
            for expression in parsed.expressions
            if isinstance(expression, exp.Alias)
        }

        # Step 8: Validate referenced columns
        for column in parsed.find_all(exp.Column):

            column_name = column.name.lower()

            # Allow wildcard
            if column_name == "*":
                continue

            # Allow SELECT aliases
            if (
                not column.table
                and column_name in select_aliases
            ):
                continue

            # Qualified column: e.name
            if column.table:

                table_name = table_aliases.get(
                    column.table.lower()
                )

                if table_name is None:
                    raise ValueError(
                        f"Unknown table alias '{column.table}'."
                    )

                if column_name not in database_schema[table_name]:
                    raise ValueError(
                        f"Column '{column_name}' does not exist "
                        f"in table '{table_name}'."
                    )

            # Unqualified column: name
            else:

                matching_tables = [
                    alias
                    for alias, table_name in table_aliases.items()
                    if column_name in database_schema[table_name]
                ]

                if len(matching_tables) == 0:
                    raise ValueError(
                        f"Column '{column_name}' does not exist "
                        "in the selected database tables."
                    )

                if len(matching_tables) > 1:
                    raise ValueError(
                        f"Column '{column_name}' is ambiguous. "
                        "Please specify its table."
                    )

        # Step 9: Return validated SQL
        return safe_sql

    finally:
        if connection is not None:
            connection.close()




def explain_sql(sql, schema):
    prompt = f"""
    You are an expert MySQL tutor.

    Explain the following SQL query in simple English.

    DATABASE SCHEMA:
    {schema}

    SQL QUERY:
    {sql}

    Explain using these sections:

    1. Purpose:
       What does this query do?

    2. Tables:
       Which database tables are used?

    3. Conditions:
       Explain the WHERE conditions, if present.

    4. Output:
       What information will this query return?

    5. Simple Example:
       Give a small example of how this query works.

    Instructions:
    - Use simple English.
    - Explain step by step.
    - Do not generate or modify SQL.
    - Do not execute the query.
    - Keep the explanation beginner-friendly.
    """

    return ask_gemini(prompt)
