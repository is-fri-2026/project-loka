from rest_framework import serializers

from .models import Resource, Reservation, User


class ResourceSerializer(serializers.ModelSerializer):

    # Kapaciteta vira mora biti najmanj 1
    capacity = serializers.IntegerField(
        min_value=1,
        max_value=2147483647,
        required=False,
    )

    class Meta:
        model = Resource
        fields = [
            "id",
            "name",
            "resource_type",
            "location",
            "capacity",
            "is_active",
        ]

class ReservationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Reservation
        fields = [
            "id",
            "user",
            "resource",
            "start",
            "end",
            "status",
        ]
        read_only_fields = [
            "id",
            "user",
            "end",
            "status",
        ]

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "role"]
        read_only_fields = fields