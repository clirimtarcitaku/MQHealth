# Mosquitto authentication

The broker refuses anonymous connections. Users live in `config/passwd`
(hashed, never committed) and permissions in `config/acl`.

Create the file and the users (run from `MQHealth.Server/`):

```sh
docker compose run --rm mqtt mosquitto_passwd -c -b /mosquitto/config/passwd mqhealth-api <api-password>
docker compose run --rm mqtt mosquitto_passwd -b /mosquitto/config/passwd device <device-password>
docker compose restart mqtt
```

Give the API its credentials:

```sh
dotnet user-secrets set "Mqtt:Username" "mqhealth-api"
dotnet user-secrets set "Mqtt:Password" "<api-password>"
```

Devices and the `mqtt-perf` scripts connect with `MQTT_USERNAME=device` and
`MQTT_PASSWORD=<device-password>`.

## Per-device users (production)

`device` is a shared simulator account: the ACL lets it publish as any device,
which is what `mqtt-perf` and `scripts/send-temperature.ps1` need. Do not create
it on a production broker.

A real device gets its own user, named exactly like its `DeviceIdentifier` in
MQHealth. The ACL (`pattern write .../devices/%u/metrics`) then only lets it
publish under its own identifier, so a leaked password cannot fake another
device's readings:

```sh
docker compose run --rm mqtt mosquitto_passwd -b /mosquitto/config/passwd D-001 <device-password>
docker compose restart mqtt
```

The topic format does not change.

## TLS (optional)

Port 1883 stays plain MQTT. To also accept TLS on 8883, put `ca.crt`,
`server.crt` and `server.key` in `config/certs/` (ignored by git), uncomment the
8883 block in `config/mosquitto.conf`, publish port 8883 in `docker-compose.yml`
and restart the broker. A self-signed CA for local testing:

```sh
openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj "/CN=mqhealth-ca" -keyout ca.key -out ca.crt
openssl req -newkey rsa:2048 -nodes -subj "/CN=localhost" -keyout server.key -out server.csr
openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 365 -out server.crt
```

Point the API at it with `Mqtt:Port=8883` and `Mqtt:UseTls=true`; the host must
trust the CA.
