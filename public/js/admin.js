
import { connectWebSocket } from './ws.js';

let ws;
let game;


const statusBar = document.getElementById('status-bar');

const questionsList = document.getElementById('questions-list');
const answersPanel = document.getElementById('answers-panel');
const teamsPanel = document.getElementById('teams-panel');

const revealAllButton = document.getElementById('reveal-all');
const hideAllButton = document.getElementById('hide-all');

const addTeamButton = document.getElementById('add-team-button');
const newTeamNameInput = document.getElementById('new-team-name');
const newTeamColorInput = document.getElementById('new-team-color');

const resetButton = document.getElementById('reset-state');
const importButton = document.getElementById('import-state');
const importFile = document.getElementById('import-file');
const exportButton = document.getElementById('export-state');

function send(type, payload) {
    if (ws && ws.readyState === 1) {
        ws.send(JSON.stringify({ type, payload }));
    }
}

function render() {
    if (!game) return;

    // Questions
    questionsList.innerHTML = '';
    game.questions.forEach(q => {
        const button = document.createElement('button');
        button.textContent = q.prompt;
        button.classList.toggle('active', q.id === game.currentQuestionId);
        button.onclick = () => send('question:set', { questionId: q.id });
        questionsList.appendChild(button);
    });

    // Answers
    const currentQuestion = game.questions.find(q => q.id === game.currentQuestionId);
    answersPanel.innerHTML = '';
    if (currentQuestion) {
        currentQuestion.answers.forEach(a => {
            const div = document.createElement('div');
            div.textContent = a.text;
            div.classList.add('answer-item');
            div.classList.toggle('revealed', a.revealed);
            div.onclick = () => send('answer:reveal', { questionId: currentQuestion.id, answerId: a.id, revealed: !a.revealed });
            answersPanel.appendChild(div);
        });
    }

    // Teams
    teamsPanel.innerHTML = '';
    game.teams.forEach(t => {
        const div = document.createElement('div');
        div.classList.add('team-item');
        div.innerHTML = `
            <input type="text" value="${t.name}" data-id="${t.id}" class="team-name">
            <input type="color" value="${t.color}" data-id="${t.id}" class="team-color">
            <span>${t.score}</span>
            <button data-id="${t.id}" class="score-inc">+</button>
            <button data-id="${t.id}" class="score-dec">-</button>
        `;
        teamsPanel.appendChild(div);
    });
}

function handleMessage(event) {
    const { type, payload } = JSON.parse(event.data);
    if (type === 'state:init' || type === 'state:update') {
        game = payload.game;
        render();
    } else if (type === 'error') {
        alert(payload.message);
    }
}

function onOpen() {
    statusBar.textContent = 'Connected';
    statusBar.classList.add('connected');
}

function onClose() {
    statusBar.textContent = 'Disconnected';
    statusBar.classList.remove('connected');
}

ws = connectWebSocket(handleMessage, onOpen, onClose);

// Event Listeners
revealAllButton.onclick = () => {
    if(game.currentQuestionId) {
        send('answer:bulk', { questionId: game.currentQuestionId, revealed: true });
    }
};

hideAllButton.onclick = () => {
    if(game.currentQuestionId) {
        send('answer:bulk', { questionId: game.currentQuestionId, revealed: false });
    }
};

addTeamButton.onclick = () => {
    const name = newTeamNameInput.value;
    const color = newTeamColorInput.value;
    if (name) {
        send('team:upsert', { team: { id: `t${Date.now()}`, name, color, score: 0 } });
        newTeamNameInput.value = '';
    }
};

teamsPanel.addEventListener('click', e => {
    const id = e.target.dataset.id;
    if (!id) return;

    if (e.target.classList.contains('score-inc')) {
        send('team:score', { teamId: id, delta: 1 });
    }
    if (e.target.classList.contains('score-dec')) {
        send('team:score', { teamId: id, delta: -1 });
    }
});

teamsPanel.addEventListener('change', e => {
    const id = e.target.dataset.id;
    if (!id) return;

    const team = game.teams.find(t => t.id === id);
    if(team) {
        const name = teamsPanel.querySelector(`.team-name[data-id='${id}']`).value;
        const color = teamsPanel.querySelector(`.team-color[data-id='${id}']`).value;
        send('team:upsert', { team: { ...team, name, color } });
    }
});

resetButton.onclick = () => send('state:reset', {});

exportButton.onclick = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(game, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "game.json");
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
};

importButton.onclick = () => importFile.click();
importFile.onchange = (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedGame = JSON.parse(e.target.result);
                send('state:import', { game: importedGame });
            } catch (err) {
                alert('Invalid JSON file');
            }
        };
        reader.readAsText(file);
    }
};
