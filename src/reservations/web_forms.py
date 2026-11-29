from django import forms


class ReservationForm(forms.Form):
    start = forms.DateTimeField(
        label="Začetek termina",
        widget=forms.DateTimeInput(attrs={"type": "datetime-local", "step": 3600}),
    )