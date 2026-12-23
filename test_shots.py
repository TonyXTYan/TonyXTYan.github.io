"""Pictures of the CHSH Game: the host dashboard mid-game and a player's phone on a question.

Reuses the browser tests' fixtures (a server of its own with an empty database). The teams are made up,
and the scores are the game's own, from the answers that the simulated players give."""
import random
import threading
from pathlib import Path

import socketio
from playwright.sync_api import expect

SOCKET_IO_URL = 'https://cdn.socket.io/4.6.0/socket.io.min.js'  # as in conftest.py

OUT = Path(__file__).resolve().parents[3] / 'shots'
ROUNDS = 14  # each simulated team stops answering after this round, so the game is caught mid-way
TEAMS = {
    # name: chance that the second player answers yes (the first always does)
    'Blue Herons': 0.85, 'Night Owls': 0.75, 'Tangerine': 0.7,
    'Lab Rats': 0.6, 'Paper Planes': 0.55, 'Quiet Comets': 0.5,
}


def _page(browser, server, socket_io_script, width, height, path):
    context = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=2)
    page = context.new_page()

    def route(r):
        if r.request.url.startswith(server):
            r.continue_()
        elif r.request.url == SOCKET_IO_URL:
            r.fulfill(content_type='text/javascript', body=socket_io_script)
        else:
            r.abort()

    page.route('**/*', route)
    page.goto(server + path)
    status = '#connection-status-dash' if path.startswith('/dashboard') else '#connectionStatus'
    expect(page.locator(status)).to_contain_text('Connected to server')
    return page


def test_pictures(browser, server, socket_io_script):
    host = _page(browser, server, socket_io_script, 1440, 900, '/dashboard')
    rng = random.Random(7)
    clients, done = [], []

    def player(event, team, p):
        client = socketio.Client()
        clients.append(client)
        joined, finished = threading.Event(), threading.Event()
        done.append(finished)

        @client.on('new_question')
        def answer(q):
            if q['round_number'] > ROUNDS:
                finished.set()
                return
            # One player always answers yes; the other says yes with this team's chance, so teams score differently
            mine = True if event == 'create_team' else rng.random() < p
            client.emit('submit_answer', {'round_id': q['round_id'], 'item': q['item'], 'answer': mine})

        client.on('team_created', lambda d: joined.set())
        client.on('team_joined', lambda d: joined.set())
        client.connect(server)
        client.emit(event, {'team_name': team})
        assert joined.wait(10), team

    for team, p in TEAMS.items():
        for event in ('create_team', 'join_team'):
            player(event, team, p)

    # Two real phones as one more team, to show the player's screen
    phones = [_page(browser, server, socket_io_script, 390, 844, '/') for _ in range(2)]
    phones[0].get_by_role('button', name='Start a team').click()
    phones[0].get_by_label('Team name', exact=True).fill('Photon Pals')
    phones[0].get_by_role('button', name='Start team').click()
    phones[1].get_by_role('button', name='Join a team', exact=True).click()
    phones[1].get_by_role('button', name='Join team: Photon Pals').click()
    for phone in phones:
        expect(phone.locator('#nextStepTitle')).to_have_text('Agree your plan')

    host.locator('#start-game-btn').click()
    for finished in done:
        assert finished.wait(60), 'a simulated team did not reach its last round'
    # The phones answer a few rounds too, so their team has a score
    for _ in range(5):
        for phone in phones:
            expect(phone.locator('#questionSection')).to_be_visible()
            phone.locator('#trueBtn' if rng.random() < 0.5 else '#falseBtn').click()
        host.wait_for_timeout(400)
    for phone in phones:
        expect(phone.locator('#questionSection')).to_be_visible()
    host.wait_for_timeout(1500)

    phones[0].screenshot(path=str(OUT / 'phone-question.png'))
    host.screenshot(path=str(OUT / 'dashboard.png'))
    host.screenshot(path=str(OUT / 'dashboard-full.png'), full_page=True)
    for client in clients:
        client.disconnect()
