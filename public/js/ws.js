
export function connectWebSocket(onMessage, onOpen, onClose) {
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const host = window.location.host;
    const ws = new WebSocket(`${protocol}://${host}`);

    ws.onopen = () => {
        console.log('WebSocket connected');
        if (onOpen) onOpen();
    };

    ws.onmessage = onMessage;

    ws.onclose = () => {
        console.log('WebSocket disconnected. Reconnecting in 2 seconds...');
        if (onClose) onClose();
        setTimeout(() => connectWebSocket(onMessage, onOpen, onClose), 2000);
    };

    ws.onerror = (err) => {
        console.error('WebSocket error:', err);
        ws.close();
    };

    return ws;
}
