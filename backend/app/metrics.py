from prometheus_client import Gauge


registered_users = Gauge("devtrackr_registered_users", "Number of registered DevTrackr users")
