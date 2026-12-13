
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import AllowAny

from rest_framework.permissions import IsAuthenticated
from .serializers import RegisterSerializer
from .models import Profile
from rest_framework.views import APIView
from .serializers import ProfileSerializer


class RegisterAPIView(generics.CreateAPIView):

    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.save()

        Profile.objects.create(
            user=user,
            role='USER'
        )

        return Response(
            {
                "message": "Registration successful!",
                "username": user.username,
                "email": user.email
            },
            status=status.HTTP_201_CREATED
        )


class ProfileAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        profile = Profile.objects.get(
            user=request.user
        )

        serializer = ProfileSerializer(profile)

        return Response(serializer.data)