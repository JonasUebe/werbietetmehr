
# Wer bietet mehr

A minimal web application for the game show "Wer bietet mehr".

## Features

- Display and Admin roles
- Real-time updates with WebSockets
- In-memory state with JSON file persistence
- No build steps, no frontend frameworks
- Runs in a single Docker container

## Running the application

### Local

```bash
npm install
node server.mjs
```

### Docker

```bash
docker-compose up --build
```

Or manually:

```bash
docker build -t wer-bietet-mehr .
docker run -p 3000:3000 -v ${PWD}/data:/app/data wer-bietet-mehr
```

The application will be available at [http://localhost:3000](http://localhost:3000).

- **Display**: [http://localhost:3000/display.html](http://localhost:3000/display.html)
- **Admin**: [http://localhost:3000/admin.html](http://localhost:3000/admin.html)
