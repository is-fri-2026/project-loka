from rest_framework import serializers

from .models import Resource, Reservation


class ResourceSerializer(serializers.ModelSerializer):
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