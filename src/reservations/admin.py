
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User, Resource, Reservation, Maintenance


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ("username", "email", "role", "is_active", "is_staff")
    list_filter = ("role", "is_active", "is_staff")
    search_fields = ("username", "email")

    fieldsets = UserAdmin.fieldsets + (
        ("DomBook", {"fields": ("role",)}),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        ("DomBook", {"fields": ("email", "role")}),
    )


@admin.register(Resource)
class ResourceAdmin(admin.ModelAdmin):
    list_display = ("name", "resource_type", "location", "capacity", "is_active")
    list_filter = ("resource_type", "is_active")
    search_fields = ("name", "location")


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    list_display = ("user", "resource", "start", "end", "status")
    list_filter = ("status", "resource")
    search_fields = ("user__username", "resource__name")
    date_hierarchy = "start"


@admin.register(Maintenance)
class MaintenanceAdmin(admin.ModelAdmin):
    list_display = ("resource", "start", "end", "description")
    list_filter = ("resource",)
    search_fields = ("resource__name", "description")
    date_hierarchy = "start"
