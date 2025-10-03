const canvas = document.getElementById("canvas")

const context = canvas.getContext("2d");
canvas.width = 600;
canvas.height = 600;

// empty
const E = '';
// wall
const W = '*';
const mapLayout = [
    [E, W, E, E, E, E, E, E, E, E],
    [E, E, E, E, E, E, W, E, E, E],
    [E, E, E, E, E, E, E, E, E, E],
    [E, E, E, E, E, E, E, E, E, E],
    [E, E, E, E, E, E, E, E, E, E],
    [E, E, E, E, E, E, E, E, E, E],
    [E, E, E, E, E, E, E, E, E, E],
    [E, E, E, E, E, E, E, E, E, E],
    [E, E, E, E, E, E, E, E, E, E],
    [E, E, E, E, E, E, E, E, E, W],
];

let cellSize = canvas.height / mapLayout.length;
let maxCellIndex = mapLayout.length - 1;


class PlayerLocation {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    toString() {
        return `X: ${this.x}, Y: ${this.y}`;
    }
}

const DIRECTION_UP = 'U';
const DIRECTION_DOWN = 'D';
const DIRECTION_LEFT = 'L';
const DIRECTION_RIGHT = 'R';


class PlayerUnit {
    constructor(playerLocation, direction, color) {
        this.playerLocation = playerLocation;
        this.direction = direction;
        this.color = color;
    }
}

let player1Location = new PlayerLocation(1, 5);
let player1Unit = new PlayerUnit(player1Location, DIRECTION_RIGHT, 'yellow');

let player2Location = new PlayerLocation(3, 7);
let player2Unit = new PlayerUnit(player2Location, DIRECTION_UP, 'orange');


let playerUnits = [player1Unit, player2Unit];

function drawPlayerUnit(playerUnit) {
    const EMPTY_SECTOR_ANGLE = Math.PI / 3;
    const ANGLE_SHIFT = EMPTY_SECTOR_ANGLE / 2;
    const PLAYER_UNIT_SIZE_SCALE = 0.9;

    let startAngle;
    let endAngle;
    switch (playerUnit.direction) {
        case DIRECTION_UP:
            startAngle = 3 * Math.PI / 2 + ANGLE_SHIFT;
            endAngle = 3 * Math.PI / 2 - ANGLE_SHIFT;
            break;
        case DIRECTION_DOWN:
            startAngle = Math.PI / 2 + ANGLE_SHIFT;
            endAngle = Math.PI / 2 - ANGLE_SHIFT;
            break;
        case DIRECTION_LEFT:
            startAngle = Math.PI + ANGLE_SHIFT;
            endAngle = Math.PI - ANGLE_SHIFT;
            break;
        case DIRECTION_RIGHT:
            startAngle = 0 + ANGLE_SHIFT;
            endAngle = Math.PI * 2 - ANGLE_SHIFT;
            break;
    }

    context.fillStyle = playerUnit.color;
    context.beginPath();
    context.moveTo(playerUnit.playerLocation.x * cellSize + cellSize / 2, playerUnit.playerLocation.y * cellSize + cellSize / 2);
    context.arc(playerUnit.playerLocation.x * cellSize + cellSize / 2, playerUnit.playerLocation.y * cellSize + cellSize / 2, (cellSize / 2) * PLAYER_UNIT_SIZE_SCALE, startAngle, endAngle, false);
    context.closePath();
    context.fill();
}

function drawMap() {
    context.fillStyle = 'blue';

    mapLayout.forEach((row, rowIndex) => {
        row.forEach((mapTile, columnIndex) => {
            if (mapTile === W) {
                context.fillRect(cellSize * columnIndex, cellSize * rowIndex, cellSize, cellSize);
            }
        })
    });
}

function draw() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawMap();
    playerUnits.forEach(unit => drawPlayerUnit(unit));
}

function movePlayers() {
    // playerUnits.forEach(unit => {
    //     switch (unit.direction) {
    //         case DIRECTION_UP:
    //             unit.playerLocation.y = Math.min(0, Math.max(cellSize, unit.playerLocation.y - 1));
    //             break;
    //         case DIRECTION_DOWN:
    //             unit.playerLocation.y = Math.min(0, Math.max(cellSize, unit.playerLocation.y + 1));
    //             break;
    //         case DIRECTION_LEFT:
    //             unit.playerLocation.x = Math.min(0, Math.max(cellSize, unit.playerLocation.x - 1));
    //             break;
    //         case DIRECTION_RIGHT:
    //             unit.playerLocation.x = Math.min(0, Math.max(cellSize, unit.playerLocation.x + 1));
    //             break;
    //     }
    // })
    console.log('Player location before = ' + player1Unit.playerLocation);
    switch (player1Unit.direction) {
        case DIRECTION_UP:
            player1Unit.playerLocation.y = Math.max(0, player1Unit.playerLocation.y - 1);
            break;
        case DIRECTION_DOWN:
            player1Unit.playerLocation.y = Math.min(maxCellIndex, player1Unit.playerLocation.y + 1);
            break;
        case DIRECTION_LEFT:
            player1Unit.playerLocation.x = Math.max(0, player1Unit.playerLocation.x - 1);
            break;
        case DIRECTION_RIGHT:
            player1Unit.playerLocation.x = Math.min(maxCellIndex, player1Unit.playerLocation.x + 1);
            break;
    }

    console.log('Player location after = ' + player1Unit.playerLocation);
}

function processGameStep() {
    movePlayers();
}

let lastUpdateTime = null;

let gameIterationNumber = 0;

function gameLoop(timestamp) {
    const now = Date.now();
    let timeElapsedSinceLastGameUpdate = now - lastUpdateTime;
    const ITERATION_DURATION = 1000;
    let numberOfGameIterationsToProcess;
    if (lastUpdateTime != null) {
        numberOfGameIterationsToProcess = Math.floor(timeElapsedSinceLastGameUpdate / ITERATION_DURATION);
    } else {
        numberOfGameIterationsToProcess = 1;
    }

    if (numberOfGameIterationsToProcess > 0) {
        console.log(numberOfGameIterationsToProcess)
        let i = 0;
        while (i < numberOfGameIterationsToProcess) {
            console.log("---" + i);
            i++;
            gameIterationNumber++;
            console.log(`Iteration #${gameIterationNumber}`);
            processGameStep();
            draw();
        }
        lastUpdateTime = now;
    }

    requestAnimationFrame(gameLoop);
}

gameLoop(lastUpdateTime);


document.addEventListener('keydown', (key) => {
    console.log(key);
    switch (key.key) {
        case 'w':
            player1Unit.direction = DIRECTION_UP;
            break;
        case 'a':
            player1Unit.direction = DIRECTION_LEFT;
            break;
        case 's':
            player1Unit.direction = DIRECTION_DOWN;
            break;
        case 'd':
            player1Unit.direction = DIRECTION_RIGHT;
            break;
    }
    console.log(player1Unit.direction);
})