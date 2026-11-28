from django.db.models import F, Q
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):

    class Role(models.TextChoices):
        RESIDENT = "RESIDENT", "Stanovalec"
        MANAGER = "MANAGER", "Upravitelj"

    email = models.EmailField(unique=True)

    role = models.CharField(
        max_length=10,
        choices=Role.choices,
        default=Role.RESIDENT
    )

class Resource(models.Model):

    class ResourceType(models.TextChoices):
        WASHING_MACHINE = "WASHING_MACHINE", "Pralni stroj"
        DRYER = "DRYER", "Sušilni stroj"
        GYM = "GYM", "Fitnes"
        KITCHEN = "KITCHEN", "Kuhinja"
        COMMON_ROOM = "COMMON_ROOM", "Skupni prostor"
        OTHER = "OTHER", "Drugo"

    name = models.CharField(max_length=100)
    resource_type = models.CharField(
        max_length=30,
        choices=ResourceType.choices
    )
    location = models.CharField(max_length=150)
    capacity = models.PositiveIntegerField(default=1)
    is_active = models.BooleanField(default=True)
    


    def __str__(self):
        return self.name
    
    class Meta:
            constraints = [
                models.CheckConstraint(
                    condition=Q(capacity__gte=1),
                    name="resource_capacity_at_least_one"
                )
            ]


class Reservation(models.Model):

    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Aktivna"
        CANCELLED = "CANCELLED", "Preklicana"

    user = models.ForeignKey(
        "User",
        on_delete=models.CASCADE,
        related_name="reservations"
    )
    resource = models.ForeignKey(
        Resource,
        on_delete=models.CASCADE,
        related_name="reservations"
    )
    start = models.DateTimeField()
    end = models.DateTimeField()
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.ACTIVE
    )

    def __str__(self):
        return f"{self.resource} - {self.start}"
    
    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(end__gt=F("start")),
                name="reservation_end_after_start"
            )
        ]
    


class Maintenance(models.Model):

    resource = models.ForeignKey(
        Resource,
        on_delete=models.CASCADE,
        related_name="maintenance_periods"
    )
    start = models.DateTimeField()
    end = models.DateTimeField()
    description = models.TextField()

    def __str__(self):
        return f"{self.resource} - {self.start}"
    
    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(end__gt=F("start")),
                name="maintenance_end_after_start"
            )
        ]

