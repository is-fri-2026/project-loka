from django.test import SimpleTestCase

from .models import Resource


class ResourceTests(SimpleTestCase):
    def test_string_representation_is_resource_name(self):
        resource = Resource(name="Pralni stroj")

        self.assertEqual(str(resource), "Pralni stroj")
