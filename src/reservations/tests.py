from datetime import timedelta, datetime, time

from django.test import SimpleTestCase, TestCase
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework import status

from .models import User, Resource, Reservation, Maintenance
from .services import cancel_reservation
from rest_framework.test import APITestCase
from rest_framework import status


class ResourceTests(SimpleTestCase):
    def test_string_representation_is_resource_name(self):
        resource = Resource(name="Pralni stroj")

        self.assertEqual(str(resource), "Pralni stroj")

    def test_resource_has_capacity_one_by_default(self):
        resource = Resource(name="Pralni stroj")

        self.assertEqual(resource.capacity, 1)

    def test_resource_is_active_by_default(self):
        resource = Resource(name="Pralni stroj")

        self.assertTrue(resource.is_active)
        
class ReservationCancellationTests(TestCase):

    def setUp(self):
        # Ustvarimo stanovalca
        self.resident1 = User.objects.create_user(
            username="stanovalec1",
            email="stanovalec1@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        # Ustvarimo drugega stanovalca
        self.resident2 = User.objects.create_user(
            username="stanovalec2",
            email="stanovalec2@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        # Ustvarimo upravitelja
        self.manager = User.objects.create_user(
            username="upravitelj",
            email="upravitelj@test.si",
            password="Test123!",
            role=User.Role.MANAGER,
        )

        # Ustvarimo vir
        self.resource = Resource.objects.create(
            name="Pralni stroj",
            resource_type="WASHING_MACHINE",
            location="Pritličje",
            capacity=1,
        )

        # Ustvarimo rezervacijo drugega stanovalca
        start = timezone.now() + timedelta(days=1)

        self.reservation = Reservation.objects.create(
            user=self.resident2,
            resource=self.resource,
            start=start,
            end=start + timedelta(hours=1),
            status=Reservation.Status.ACTIVE,
        )

    def test_resident_can_cancel_own_reservation(self):
        cancel_reservation(
            user=self.resident2,
            reservation_id=self.reservation.id,
        )

        self.reservation.refresh_from_db()

        self.assertEqual(
            self.reservation.status,
            Reservation.Status.CANCELLED,
        )

    def test_resident_cannot_cancel_other_residents_reservation(self):
        with self.assertRaises(Reservation.DoesNotExist):
            cancel_reservation(
                user=self.resident1,
                reservation_id=self.reservation.id,
            )

    def test_manager_can_cancel_other_residents_reservation(self):
        cancel_reservation(
            user=self.manager,
            reservation_id=self.reservation.id,
        )

        self.reservation.refresh_from_db()

        self.assertEqual(
            self.reservation.status,
            Reservation.Status.CANCELLED,
        )
    
class ResourceAvailabilityTests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username="testuser",
            email="testuser@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.resource = Resource.objects.create(
            name="Pralni stroj",
            resource_type="WASHING_MACHINE",
            location="Pritličje",
            capacity=1,
        )

        self.client.force_authenticate(user=self.user)

        self.selected_date = timezone.localdate() + timedelta(days=2)

        self.start = timezone.make_aware(
            datetime.combine(self.selected_date, time(hour=10))
        )

        self.url = (
            f"/api/resources/{self.resource.id}/availability/"
            f"?date={self.selected_date.isoformat()}"
        )

    def test_available_slot_returns_true(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        slot = next(
            slot for slot in response.data["slots"]
            if slot["start"] == self.start.isoformat()
        )

        self.assertTrue(slot["available"])

    def test_reserved_slot_returns_false(self):
        Reservation.objects.create(
            user=self.user,
            resource=self.resource,
            start=self.start,
            end=self.start + timedelta(hours=1),
            status=Reservation.Status.ACTIVE,
        )

        response = self.client.get(self.url)

        slot = next(
            slot for slot in response.data["slots"]
            if slot["start"] == self.start.isoformat()
        )

        self.assertFalse(slot["available"])

    def test_maintenance_slot_returns_false(self):
        Maintenance.objects.create(
            resource=self.resource,
            start=self.start,
            end=self.start + timedelta(hours=1),
            description="Popravilo pralnega stroja",
        )

        response = self.client.get(self.url)

        slot = next(
            slot for slot in response.data["slots"]
            if slot["start"] == self.start.isoformat()
        )

        self.assertFalse(slot["available"])

    def test_inactive_resource_has_no_available_slots(self):
        self.resource.is_active = False
        self.resource.save()

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertTrue(
            all(not slot["available"] for slot in response.data["slots"])
        )

class ReservationAPICancellationTests(APITestCase):

    def setUp(self):
        self.resident1 = User.objects.create_user(
            username="api_resident1",
            email="api_resident1@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.resident2 = User.objects.create_user(
            username="api_resident2",
            email="api_resident2@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.manager = User.objects.create_user(
            username="api_manager",
            email="api_manager@test.si",
            password="Test123!",
            role=User.Role.MANAGER,
        )

        self.resource = Resource.objects.create(
            name="Pralni stroj",
            resource_type="WASHING_MACHINE",
            location="Pritličje",
        )

        start = timezone.now() + timedelta(days=2)

        self.reservation = Reservation.objects.create(
            user=self.resident2,
            resource=self.resource,
            start=start,
            end=start + timedelta(hours=1),
        )

        self.url = (
            f"/api/reservations/{self.reservation.id}/cancel/"
        )

    def test_resident_can_cancel_own_reservation(self):
        self.client.force_authenticate(user=self.resident2)

        response = self.client.post(self.url)

        self.assertEqual(response.status_code, 200)

        self.reservation.refresh_from_db()
        self.assertEqual(
            self.reservation.status,
            Reservation.Status.CANCELLED,
        )

    def test_resident_cannot_cancel_other_reservation(self):
        self.client.force_authenticate(user=self.resident1)

        response = self.client.post(self.url)

        self.assertEqual(response.status_code, 404)

    def test_manager_can_cancel_any_reservation(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.post(self.url)

        self.assertEqual(response.status_code, 200)

        self.reservation.refresh_from_db()
        self.assertEqual(
            self.reservation.status,
            Reservation.Status.CANCELLED,
        )

class ResourceAPIPermissionTests(APITestCase):

    def setUp(self):
        self.resident = User.objects.create_user(
            username="permission_resident",
            email="permission_resident@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.manager = User.objects.create_user(
            username="permission_manager",
            email="permission_manager@test.si",
            password="Test123!",
            role=User.Role.MANAGER,
        )

        self.resource = Resource.objects.create(
            name="Pralni stroj",
            resource_type="WASHING_MACHINE",
            location="Pritličje",
            capacity=1,
        )

        self.url = "/api/resources/"
        self.detail_url = f"/api/resources/{self.resource.id}/"

        self.resource_data = {
            "name": "Nov pralni stroj",
            "resource_type": "WASHING_MACHINE",
            "location": "Prvo nadstropje",
            "capacity": 1,
            "is_active": True,
        }

    def test_anonymous_user_can_view_resources(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_resident_can_view_resources(self):
        self.client.force_authenticate(user=self.resident)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_resident_cannot_create_resource(self):
        self.client.force_authenticate(user=self.resident)

        response = self.client.post(
            self.url, self.resource_data, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_resident_cannot_update_resource(self):
        self.client.force_authenticate(user=self.resident)

        response = self.client.put(
            self.detail_url, self.resource_data, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_resident_cannot_delete_resource(self):
        self.client.force_authenticate(user=self.resident)

        response = self.client.delete(self.detail_url)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_manager_can_create_resource(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.post(
            self.url, self.resource_data, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_manager_can_update_resource(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.put(
            self.detail_url, self.resource_data, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_manager_can_delete_resource(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.delete(self.detail_url)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)


