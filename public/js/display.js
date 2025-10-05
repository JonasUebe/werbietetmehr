
import { connectWebSocket } from './ws.js';

const questionPrompt = document.getElementById('question-prompt');
const answerGrid = document.getElementById('answer-grid');
const scoreboard = document.getElementById('scoreboard');

function render(game) {
    const currentQuestion = game.questions.find(q => q.id === game.currentQuestionId);

    if (currentQuestion) {
        questionPrompt.textContent = currentQuestion.prompt;
        answerGrid.innerHTML = '';
        for (let i = 0; i < 30; i++) {
            const answer = currentQuestion.answers[i];
            const cell = document.createElement('div');
            cell.classList.add('answer-cell');
            if (answer && answer.revealed) {
                cell.innerHTML = `${answer.text} <span class="answer-detail">${answer.detail}</span>`;
                cell.classList.add('revealed');
            } else {
                cell.textContent = i + 1;
            }
            answerGrid.appendChild(cell);
        }
    }

    scoreboard.innerHTML = '';
    game.teams.forEach(team => {
        const teamDiv = document.createElement('div');
        teamDiv.classList.add('team-score');
        teamDiv.style.backgroundColor = team.color;
        teamDiv.innerHTML = `<span>${team.name}</span><span>${team.score}</span>`;
        scoreboard.appendChild(teamDiv);
    });
}

function handleMessage(event) {
    const { type, payload } = JSON.parse(event.data);
    if (type === 'state:init' || type === 'state:update') {
        render(payload.game);
    }
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'f') {
        document.documentElement.requestFullscreen();
    }
});

connectWebSocket(handleMessage);
