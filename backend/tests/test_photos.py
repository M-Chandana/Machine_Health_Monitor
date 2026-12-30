import io

import pytest

JPEG = b"\xff\xd8\xff\xe0" + b"0" * 100


@pytest.fixture
def upload(client, headers, alert_id):
    def _upload(content=JPEG, name="photo.jpg", role="operator", alert=alert_id):
        return client.post(
            f"/alerts/{alert}/photos",
            data={"photo": (io.BytesIO(content), name)},
            headers=headers(role),
        )

    return _upload


def test_photo_can_be_added_and_opened(client, headers, upload):
    response = upload()
    assert response.status_code == 201
    url = f"/photos/{response.json['photo_ids'][0]}"
    opened = client.get(url, headers=headers("manager"))
    assert opened.data == JPEG and opened.mimetype == "image/jpeg"
    assert client.get(url).status_code == 401


def test_only_real_images_are_accepted(upload):
    assert upload(content=b"<script>", name="photo.jpg").status_code == 400
    assert upload(content=b"").status_code == 400


def test_upload_rules(upload):
    assert upload(role="manager").status_code == 403
    assert upload(alert=999).status_code == 404
    assert upload(content=JPEG + b"0" * 7_000_000).status_code == 413
    for _ in range(5):
        assert upload().status_code == 201
    assert upload().status_code == 409
