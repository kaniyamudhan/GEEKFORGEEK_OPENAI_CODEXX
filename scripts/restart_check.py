import os
import subprocess
import time
import tempfile
import httpx

os.environ["SAYO_DATA"] = tempfile.mkdtemp(dir="evidence")
url = "http://127.0.0.1:8175/api/v1"
client = httpx.Client(headers={"x-sayo": "1"}, trust_env=False)
for run in range(2):
    proc = subprocess.Popen(
        [".venv/bin/python", "-m", "uvicorn", "apps.api.main:app", "--port", "8175"]
    )
    try:
        for _ in range(70):
            time.sleep(0.1)
            assert proc.poll() is None
            try:
                if client.get(url + "/health").is_success:
                    break
            except httpx.ConnectError:
                pass
        if not run:
            client.post(
                url + "/register",
                json=dict(
                    name="Restart",
                    email="restart@example.test",
                    password="test password",
                    role="Engineer",
                ),
            ).raise_for_status()
            key = client.post(
                url + "/projects",
                json=dict(name="Restart", width=10, depth=15, variant=0, floors=1),
            ).json()["id"]
            before = client.get(url + "/projects/" + key).json()
        else:
            assert (
                client.get(url + "/projects/" + key).json() == before
                and before["model"]["items"]
            )
            print("Session and project persisted across process restart")
    finally:
        proc.terminate()
        proc.wait()
