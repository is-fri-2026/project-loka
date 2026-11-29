
from django.core.management.base import BaseCommand

from reservations.models import User, Resource

from django.contrib.auth.models import Permission

class Command(BaseCommand):
    help = "Create initial demo users and resources"

    def handle(self, *args, **options):
        # Demo uporabnika
        users = [
            {
                "username": "stanovalec",
                "email": "stanovalec@example.com",
                "role": User.Role.RESIDENT,
                "password": "Stanovalec123!",
            },
            {
                "username": "upravitelj",
                "email": "upravitelj@example.com",
                "role": User.Role.MANAGER,
                "password": "Upravitelj123!",
            },
        ]

        for data in users:
            user, created = User.objects.get_or_create(
                username=data["username"],
                defaults={
                    "email": data["email"],
                    "role": data["role"],
                },
            )

            if created:
                user.set_password(data["password"])
                user.save()
                self.stdout.write(f"Created user: {user.username}")
            else:
                self.stdout.write(f"User already exists: {user.username}")

            if user.username == "upravitelj" and user.role == User.Role.MANAGER:
                if not user.is_staff:
                    user.is_staff = True
                    user.save(update_fields=["is_staff"])

                resource_permissions = Permission.objects.filter(
                    content_type__app_label="reservations",
                    content_type__model="resource",
                    codename__in=["view_resource", "add_resource", "change_resource", "change_resource", "delete_resource"],
                )
                user.user_permissions.add(*resource_permissions)

        # Demo viri
        resources = [
            ("Pralni stroj 1", "WASHING_MACHINE", "Klet", 1),
            ("Pralni stroj 2", "WASHING_MACHINE", "Klet", 1),
            ("Sušilni stroj 1", "DRYER", "Klet", 1),
            ("Sušilni stroj 2", "DRYER", "Klet", 1),
            ("Fitnes", "GYM", "Pritličje", 10),
            ("Skupna kuhinja", "KITCHEN", "1. nadstropje", 5),
        ]

        for name, resource_type, location, capacity in resources:
            resource, created = Resource.objects.get_or_create(
                name=name,
                defaults={
                    "resource_type": resource_type,
                    "location": location,
                    "capacity": capacity,
                    "is_active": True,
                },
            )

            if created:
                self.stdout.write(f"Created resource: {resource.name}")
            else:
                self.stdout.write(f"Resource already exists: {resource.name}")

        self.stdout.write(
            self.style.SUCCESS("Demo data successfully initialized!")
        )
