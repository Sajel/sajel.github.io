const canvas = document.getElementById("canvas")
const hpCanvas = document.getElementById("hp-canvas")

const context = canvas.getContext("2d");
const hpCanvasContext = hpCanvas.getContext("2d");
canvas.width = 600;
canvas.height = 600;

// empty
const E = '';
// wall
const W = '*';
const mapLayout = [
    [E, W, E, E, E, E, E, E, E, E],
    [E, E, E, E, W, E, W, E, E, E],
    [E, E, E, E, W, E, W, E, E, E],
    [E, E, E, E, W, E, W, E, E, E],
    [E, E, E, E, W, E, E, E, E, E],
    [E, E, E, E, E, E, E, E, E, E],
    [E, E, E, E, E, E, E, E, E, E],
    [E, E, E, E, E, E, E, E, E, E],
    [E, E, E, E, E, E, E, E, E, E],
    [E, E, E, E, E, E, E, E, E, W],
];

let cellSize = canvas.height / mapLayout.length;
let maxCellIndex = mapLayout.length - 1;


class MapCoordinates {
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


const PLAYER_STATE_MOVING = 'M';
const PLAYER_STATE_LAUNCHING = 'L';


const INITIAL_HEALTH = 10;

class PlayerUnit {
    constructor(playerLocation, direction, color, playerNumber) {
        this.playerLocation = playerLocation;
        this.direction = direction;
        this.color = color;
        this.moving = false;
        this.requestedMissileLaunch = false;
        this.state = PLAYER_STATE_MOVING;
        this.receivedDamageLastRound = false;
        this.health = INITIAL_HEALTH;
        this.playerNumber = playerNumber;
    }
}

let player1Location = new MapCoordinates(1, 5);
let player1Unit = new PlayerUnit(player1Location, DIRECTION_RIGHT, 'yellow', 1);

let player2Location = new MapCoordinates(3, 7);
let player2Unit = new PlayerUnit(player2Location, DIRECTION_UP, 'orange', 2);


let playerUnits = [player1Unit, player2Unit];

class Missile {
    constructor(coordinates, direction) {
        this.coordinates = coordinates;
        this.direction = direction;
        this.launched = false;
    }
}

const GAME_STATE_ACTIVE = 'ACTIVE';
const GAME_STATE_FINISHED = 'FINISHED';

class Game {
    #iterationNumber = 0;
    #lastUpdateTime = null;
    mapLayout;
    playerUnits;
    missiles = [];
    winnerPlayer;

    constructor(mapLayout, playerUnits) {
        this.mapLayout = mapLayout;
        this.playerUnits = playerUnits;
        this.state = GAME_STATE_ACTIVE;
    }

    process() {
        const now = Date.now();
        let lastUpdateTime = this.#lastUpdateTime;
        const timeElapsedSinceLastGameUpdate = now - lastUpdateTime;
        const ITERATION_DURATION = 50;
        let numberOfGameIterationsToProcess;
        if (lastUpdateTime != null) {
            numberOfGameIterationsToProcess = Math.floor(timeElapsedSinceLastGameUpdate / ITERATION_DURATION);
        } else {
            numberOfGameIterationsToProcess = 1;
        }

        if (numberOfGameIterationsToProcess > 0) {
            let i = 0;
            while (i < numberOfGameIterationsToProcess) {
                i++;
                this.#processNextIteration();
                draw();
            }
            this.#lastUpdateTime = now;
        }
    }

    #processNextIteration() {
        if (this.state === GAME_STATE_FINISHED) {
            return;
        }
        this.#iterationNumber++;
        console.log("=====================================");
        console.log(`Iteration #${this.#iterationNumber}`);
        this.#resetPlayersTemporalEffects();
        this.#moveMissiles();
        if (this.state === GAME_STATE_FINISHED) {
            alert(`Game is finished. Player ${this.winnerPlayer.playerNumber} won!`);
            return;
        }
        this.#launchMissiles();
        if (this.#iterationNumber % 2 === 0) {
            this.#movePlayers();
        }
    }

    #resetPlayersTemporalEffects() {
        this.playerUnits.forEach(playerUnit => {
            if (playerUnit.state === PLAYER_STATE_LAUNCHING) {
                playerUnit.state = PLAYER_STATE_MOVING;
            }
            if (playerUnit.receivedDamageLastRound) {
                playerUnit.receivedDamageLastRound = false;
            }
        });
    }

    #launchMissiles() {
        console.log("----------------------------");
        console.log("Launching missiles");
        playerUnits.forEach((playerUnit, index) => {
            if (playerUnit.requestedMissileLaunch) {
                console.log(`Player ${index + 1} launching missile`);
                playerUnit.state = PLAYER_STATE_LAUNCHING;

                let missileDirection = playerUnit.direction;
                let initialMissileCoordinates = new MapCoordinates(playerUnit.playerLocation.x, playerUnit.playerLocation.y);
                const missile = new Missile(initialMissileCoordinates, missileDirection);
                this.missiles.push(missile)
                playerUnit.requestedMissileLaunch = false;
            }
        });
    }

    #moveMissiles() {
        console.log("----------------------------");
        console.log("Moving missiles");

        const remainedMissiles = [];
        this.missiles.forEach((missile, index) => {
            missile.launched = true;
            let nextDesirableCoordinates = this.#getNextDesirableLocation(missile.coordinates, missile.direction);
            if (nextDesirableCoordinates.x < 0
                || nextDesirableCoordinates.x > maxCellIndex
                || nextDesirableCoordinates.y < 0
                || nextDesirableCoordinates.y > maxCellIndex) {
                return;
            } else if (this.mapLayout[nextDesirableCoordinates.y][nextDesirableCoordinates.x] === W) {
                console.log(`Desirable location is blocked by wall`);
                return;
            }

            let playersAtSameCoordinates = this.playerUnits
                .filter((_, i) => _.playerLocation.x === nextDesirableCoordinates.x && _.playerLocation.y === nextDesirableCoordinates.y);
            if (playersAtSameCoordinates.length > 0) {
                let damagedPlayer = playersAtSameCoordinates[0];
                this.#damagePlayer(damagedPlayer);
                return;
            }

            missile.coordinates = nextDesirableCoordinates;
            remainedMissiles.push(missile);
        });
        this.missiles = remainedMissiles;
    }

    #damagePlayer(damagedPlayerUnit) {
        damagedPlayerUnit.receivedDamageLastRound = true;
        damagedPlayerUnit.health = damagedPlayerUnit.health - 1;
        if (damagedPlayerUnit.health === 0) {
            this.#processPlayerUnitDeath(damagedPlayerUnit);
        }
    }

    #processPlayerUnitDeath(deadPlayerUnit) {
        this.state = GAME_STATE_FINISHED;
        this.winnerPlayer = this.#getOtherPlayerUnits(deadPlayerUnit.playerNumber)[0];
    }

    #getPlayerUnit(playerNumber) {
        if (playerNumber !== 1 && playerNumber !== 2) {
            throw new Error('Player ' + playerNumber + ' does not exist');
        }
        return this.playerUnits[playerNumber - 1];
    }

    #getOtherPlayerUnits(playerNumber) {
        if (playerNumber !== 1 && playerNumber !== 2) {
            throw new Error('Player ' + playerNumber + ' does not exist');
        }
        return this.playerUnits.filter((_, i) => i !== playerNumber - 1);
    }

    #getNextDesirableLocation(initialLocation, direction) {
        const nextDesirableCoordinates = new MapCoordinates(initialLocation.x, initialLocation.y);
        switch (direction) {
            case DIRECTION_UP:
                nextDesirableCoordinates.y = initialLocation.y - 1;
                break;
            case DIRECTION_DOWN:
                nextDesirableCoordinates.y = initialLocation.y + 1;
                break;
            case DIRECTION_LEFT:
                nextDesirableCoordinates.x = initialLocation.x - 1;
                break;
            case DIRECTION_RIGHT:
                nextDesirableCoordinates.x = initialLocation.x + 1;
                break;
        }
        return nextDesirableCoordinates;
    }

    #movePlayers() {
        console.log("----------------------------");
        console.log("Moving players")
        this.playerUnits.forEach((playerUnit, index) => {
            const playerNumber = index + 1;
            console.log("------------");
            console.log(`Moving player ${playerNumber}`);
            if (playerUnit.moving && playerUnit.state === PLAYER_STATE_MOVING) {
                console.log('Player location before = ' + playerUnit.playerLocation);
                const nextDesirableCoordinates = this.#getNextDesirableLocation(playerUnit.playerLocation, playerUnit.direction);
                console.log(`Next desirable location is (${nextDesirableCoordinates.x}, ${nextDesirableCoordinates.y})`);

                let canMoveToDesirableLocation = true;
                if (nextDesirableCoordinates.x < 0
                    || nextDesirableCoordinates.x > maxCellIndex
                    || nextDesirableCoordinates.y < 0
                    || nextDesirableCoordinates.y > maxCellIndex) {
                    console.log(`Desirable location is out of map`);
                    canMoveToDesirableLocation = false;
                } else if (this.mapLayout[nextDesirableCoordinates.y][nextDesirableCoordinates.x] === W) {
                    console.log(`Desirable location is blocked by wall`);
                    canMoveToDesirableLocation = false;
                }
                let playersAtSameCoordinates = this.#getOtherPlayerUnits(playerNumber)
                    .filter((_, i) => _.playerLocation.x === nextDesirableCoordinates.x && _.playerLocation.y === nextDesirableCoordinates.y);
                if (playersAtSameCoordinates.length > 0) {
                    console.log(`There are players in desirable location`);
                    canMoveToDesirableLocation = false;
                }

                if (canMoveToDesirableLocation) {
                    console.log('Can move to desirable location');
                    playerUnit.playerLocation = nextDesirableCoordinates;
                }
                console.log('Player location after = ' + playerUnit.playerLocation);
            }
        });
    }

    changePlayerDirection(playerNumber, direction) {
        if (this.state === GAME_STATE_FINISHED) {
            return;
        }
        let playerUnit = this.#getPlayerUnit(playerNumber);
        if (playerUnit.direction !== direction) {
            console.log(`Player ${playerNumber} changed direction into ${direction}`);
            playerUnit.direction = direction;
        }
    }

    startPlayerMovement(playerNumber) {
        let playerUnit = this.#getPlayerUnit(playerNumber);
        if (!playerUnit.moving) {
            console.log(`Player ${playerNumber} started movement`);
            playerUnit.moving = true;
        }
    }

    stopPlayerMovement(playerNumber) {
        let playerUnit = this.#getPlayerUnit(playerNumber);
        if (playerUnit.moving) {
            console.log(`Player ${playerNumber} stopped movement`);
            playerUnit.moving = false;
        }
    }

    launchMissile(playerNumber) {
        let playerUnit = this.#getPlayerUnit(playerNumber);
        if (!playerUnit.requestedMissileLaunch) {
            console.log(`Player ${playerNumber} requested missile launch`);
            playerUnit.requestedMissileLaunch = true;
        }
    }
}

const game = new Game(mapLayout, playerUnits);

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

    if (playerUnit.receivedDamageLastRound) {
        context.fillStyle = 'red';
    } else {
        context.fillStyle = playerUnit.color;
    }
    context.beginPath();
    context.moveTo(playerUnit.playerLocation.x * cellSize + cellSize / 2, playerUnit.playerLocation.y * cellSize + cellSize / 2);
    let radius = (cellSize / 2) * PLAYER_UNIT_SIZE_SCALE;
    let fireRadius = radius * 1.2;
    context.arc(playerUnit.playerLocation.x * cellSize + cellSize / 2, playerUnit.playerLocation.y * cellSize + cellSize / 2, radius, startAngle, endAngle, false);
    context.closePath();
    context.fill();

    if (playerUnit.state === PLAYER_STATE_LAUNCHING) {
        context.fillStyle = 'red';

        context.beginPath();
        context.moveTo(playerUnit.playerLocation.x * cellSize + cellSize / 2, playerUnit.playerLocation.y * cellSize + cellSize / 2);
        context.arc(playerUnit.playerLocation.x * cellSize + cellSize / 2, playerUnit.playerLocation.y * cellSize + cellSize / 2, fireRadius, endAngle, startAngle, false);
        context.closePath();
        context.fill();
    }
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

function drawMissiles() {
    game.missiles.forEach(missile => {
        if (missile.launched) {
            let coordinates = missile.coordinates;
            context.fillStyle = 'red';
            const MISSILE_WIDTH = cellSize * 0.2;
            context.fillRect(coordinates.x * cellSize + (cellSize / 2 - MISSILE_WIDTH / 2), coordinates.y * cellSize + (cellSize / 2 - MISSILE_WIDTH / 2), MISSILE_WIDTH, MISSILE_WIDTH);
        }
    });
}

function draw() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawMap();
    drawMissiles();
    playerUnits.forEach(unit => drawPlayerUnit(unit));

    hpCanvasContext.clearRect(0, 0, hpCanvas.width, hpCanvas.height);
    const maxHealthBarLength = hpCanvas.width / playerUnits.length;
    const healthBarWidth = hpCanvas.height;

    playerUnits.forEach((playerUnit, index) => {
       let actualPlayerHeathBarLength = maxHealthBarLength * playerUnit.health / INITIAL_HEALTH;
       hpCanvasContext.fillStyle = playerUnit.color;
       hpCanvasContext.fillRect(maxHealthBarLength * index, 0, actualPlayerHeathBarLength, healthBarWidth);

        hpCanvasContext.fillStyle = "gray";   // text color
        hpCanvasContext.font = "20px Arial";   // font size and family
        hpCanvasContext.textAlign = "center";  // center horizontally
        hpCanvasContext.textBaseline = "middle"; // center vertically
        const textLabelXCoordinate = maxHealthBarLength * index + 0.5 * maxHealthBarLength;
        hpCanvasContext.fillText(`Player #${playerUnit.playerNumber}`, textLabelXCoordinate, healthBarWidth / 2);
    });
}


function gameLoop(timestamp) {
    game.process(timestamp);

    requestAnimationFrame(gameLoop);
}

gameLoop();


function getDirectionAndPlayerNumberByKey(key) {
    let direction;
    let playerNumber;
    switch (key.key) {
        case 'w':
            direction = DIRECTION_UP;
            playerNumber = 1;
            break;
        case 'a':
            direction = DIRECTION_LEFT;
            playerNumber = 1;
            break;
        case 's':
            direction = DIRECTION_DOWN;
            playerNumber = 1;
            break;
        case 'd':
            direction = DIRECTION_RIGHT;
            playerNumber = 1;
            break;
        case 'ArrowUp':
            direction = DIRECTION_UP;
            playerNumber = 2;
            break;
        case 'ArrowLeft':
            direction = DIRECTION_LEFT;
            playerNumber = 2;
            break;
        case 'ArrowDown':
            direction = DIRECTION_DOWN;
            playerNumber = 2;
            break;
        case 'ArrowRight':
            direction = DIRECTION_RIGHT;
            playerNumber = 2;
            break;
    }
    if (playerNumber) {
        return {
            direction: direction,
            playerNumber: playerNumber,
        };
    } else {
        return null;
    }
}

function getPlayerNumberThatRequestedLaunch(key) {
    switch (key.key) {
        case 'f':
            return 1;
        case '0':
            return 2;
    }
}


document.addEventListener('keydown', (key) => {
    const directionAndPlayerNumber = getDirectionAndPlayerNumberByKey(key,);

    if (directionAndPlayerNumber) {
        game.changePlayerDirection(directionAndPlayerNumber.playerNumber, directionAndPlayerNumber.direction);
        game.startPlayerMovement(directionAndPlayerNumber.playerNumber);
    } else {
        let playerNumberThatRequestedLaunch = getPlayerNumberThatRequestedLaunch(key);
        if (playerNumberThatRequestedLaunch) {
            game.launchMissile(playerNumberThatRequestedLaunch);
        }
    }
})

document.addEventListener('keyup', (key) => {
    const directionAndPlayerNumber = getDirectionAndPlayerNumberByKey(key,);

    if (directionAndPlayerNumber) {
        game.stopPlayerMovement(directionAndPlayerNumber.playerNumber);
    }
})