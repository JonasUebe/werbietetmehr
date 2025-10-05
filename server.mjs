
import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import fs from 'fs/promises';
import path from 'path';

const PORT = process.env.PORT || 3000;
const ADMIN_PIN = process.env.ADMIN_PIN || '1234';
const DATA_FILE = path.join('data', 'game.json');

let gameState = {};
let debounceTimer;

const app = express();
app.use(express.static('public'));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

async function loadGameState() {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf-8');
    gameState = JSON.parse(data);
    console.log('Game state loaded.');
  } catch (error) {
    console.error('Error loading game state:', error);
  }
}

async function saveGameState() {
  try {
    await fs.writeFile(DATA_FILE, JSON.stringify(gameState, null, 2));
    console.log('Game state saved.');
  } catch (error) {
    console.error('Error saving game state:', error);
  }
}

function debounceSave() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(saveGameState, 500);
}

function broadcastState() {
  const message = JSON.stringify({ type: 'state:update', payload: { game: gameState } });
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(message);
    }
  });
}

wss.on('connection', (ws) => {
  ws.isAdmin = true;
  ws.send(JSON.stringify({ type: 'state:init', payload: { game: gameState } }));

  ws.on('message', (message) => {
    try {
      const { type, payload } = JSON.parse(message);

      if (!ws.isAdmin) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Unauthorized' } }));
        return;
      }

      handleAdminMessage(type, payload);
    } catch (error) {
      console.error('Error processing message:', error);
      ws.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid message format' } }));
    }
  });
});

function handleAdminMessage(type, payload) {
  switch (type) {
    case 'question:set':
      gameState.currentQuestionId = payload.questionId;
      break;
    case 'answer:reveal':
      const question = gameState.questions.find(q => q.id === payload.questionId);
      if (question) {
        const answer = question.answers.find(a => a.id === payload.answerId);
        if (answer) {
          answer.revealed = payload.revealed;
        }
      }
      break;
    case 'answer:bulk':
        const q = gameState.questions.find(q => q.id === payload.questionId);
        if(q) {
            q.answers.forEach(a => a.revealed = payload.revealed);
        }
        break;
    case 'team:score':
      const team = gameState.teams.find(t => t.id === payload.teamId);
      if (team) {
        team.score += payload.delta;
      }
      break;
    case 'team:upsert':
        const existingTeam = gameState.teams.find(t => t.id === payload.team.id);
        if(existingTeam) {
            Object.assign(existingTeam, payload.team);
        } else {
            gameState.teams.push(payload.team);
        }
        break;
    case 'state:import':
        gameState = payload.game;
        break;
    case 'state:reset':
        gameState.teams.forEach(t => t.score = 0);
        gameState.questions.forEach(q => q.answers.forEach(a => a.revealed = false));
        break;
    default:
      console.log(`Unknown message type: ${type}`);
      return;
  }

  gameState.lastUpdatedISO = new Date().toISOString();
  debounceSave();
  broadcastState();
}

server.listen(PORT, async () => {
  await loadGameState();
  console.log(`Server listening on http://localhost:${PORT}`);
});
