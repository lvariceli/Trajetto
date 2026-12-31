# Trajetto

Trajetto is a delivery planning prototype for independent drivers and small logistics teams. Drivers can organize stops, track expenses and record proof of delivery. The company dashboard helps teams review route efficiency and vehicle utilization.

The driver app pairs a React and TypeScript progressive web app with an Express API. The API currently assumes a single user and stores records in a local JSON file. Use fictional deliveries on a trusted development network.

## Run locally

Use Git, Node.js 22 LTS and npm. From a terminal, run

```sh
git clone https://github.com/lvariceli/Trajetto.git
cd Trajetto
npm ci
npm run dev
```

Open [the web app](http://localhost:3000). Check [API health](http://localhost:8787/api/v1/health) if the driver view cannot load. Vite proxies API requests to Express. The development server listens on all network interfaces.

| Task | Command |
| --- | --- |
| Start only the web app | `npm run dev:web` |
| Start only the API | `npm run dev:api` |
| Check TypeScript types | `npm run lint` |
| Build the web app | `npm run build` |
| Serve the build and API together after stopping development servers | `npm start` |

## Local data and configuration

The API stores records and uploaded delivery photos or signatures under `server/data/storage` by default. Set `TRAJETTO_DATA_DIR` to use a separate test directory. **Running `npm run clean` deletes the default storage directory and the web build.**

If you change the API port with `PORT`, set `TRAJETTO_API_URL` to the matching origin in the shell that starts Vite. The default is `http://localhost:8787`.

## Get involved

See the [roadmap](ROADMAP.md) for proposed work and the [contribution guide](CONTRIBUTING.md) for testing and pull requests. Follow the [security policy](SECURITY.md) for sensitive reports.

## License

Trajetto as a whole is licensed under the [GNU Affero General Public License version 3 only](LICENSE) (AGPL-3.0-only). Files explicitly marked Apache-2.0 retain their [Apache License 2.0](LICENSES/Apache-2.0.txt) terms. Preserve those notices. Third-party dependencies retain their respective licenses.

If you modify the AGPL-covered program and users interact with that modified version over a network, prominently offer those users its corresponding source at no charge as described in section 13.
