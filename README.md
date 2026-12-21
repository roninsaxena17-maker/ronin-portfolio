# Ronin Saxena · Engineering portfolio

[Live portfolio](https://ronin-portfolio-phi.vercel.app/) · [Projects](https://ronin-portfolio-phi.vercel.app/projects.html) · [Engineering Lab](https://ronin-portfolio-phi.vercel.app/lab.html)

I build robots and software. This portfolio brings together seven projects, from a Wi-Fi rover to a browser-based LLM playground.

## Try the lab

- [Drive the HazardScout digital twin](https://ronin-portfolio-phi.vercel.app/twin.html) with WASD or the on-screen joystick. All readings and hazards are simulated.
- [Inspect HazardScout](https://ronin-portfolio-phi.vercel.app/lab.html?exp=cad&model=hazardscout) — separate the rover assembly and isolate its components.
- [Tune a line follower](https://ronin-portfolio-phi.vercel.app/lab.html?exp=pid) — adjust PID gains and watch the robot respond to eight infrared sensors.
- [Train a neural network](https://ronin-portfolio-phi.vercel.app/lab.html?exp=neural) — compare XOR predictions with and without a hidden layer.

## Run locally

From the repository root, run `python3 -m http.server 8000 --directory public` and open [localhost:8000](http://localhost:8000).

The site uses HTML, CSS and JavaScript. Vercel serves [public/](public/) directly. The CAD viewer loads Three.js on demand.

[Maintenance guide](docs/maintenance.md) · [Project pages](public/projects/) · [Lab source](public/scripts/lab/)
