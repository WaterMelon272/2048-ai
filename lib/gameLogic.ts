// lib/gameLogic.ts

export type Board = number[][];
export type Direction = 0 | 1 | 2 | 3; // 0: Left, 1: Right, 2: Up, 3: Down

// Helper: Deep copy
export const cloneBoard = (b: Board): Board => b.map(row => [...row]);

// Helper: Rotate
export const rotateLeft = (b: Board): Board => {
    const N = b.length;
    const res = Array.from({ length: N }, () => Array(N).fill(0));
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) res[N - 1 - c][r] = b[r][c];
    return res;
};
export const rotateRight = (b: Board): Board => {
    const N = b.length;
    const res = Array.from({ length: N }, () => Array(N).fill(0));
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) res[c][N - 1 - r] = b[r][c];
    return res;
};
export const rotate180 = (b: Board): Board => rotateRight(rotateRight(b));

// Logic dồn sang trái (Core logic)
const moveLeftLogic = (b: Board): { board: Board; score: number; moved: boolean } => {
    let score = 0;
    let moved = false;
    const newBoard = cloneBoard(b);

    for (let i = 0; i < 4; i++) {
        // Lọc bỏ số 0
        let row = newBoard[i].filter(v => v !== 0);
        
        // Gộp số giống nhau
        for (let j = 0; j < row.length - 1; j++) {
            if (row[j] === row[j + 1]) {
                row[j] *= 2;
                score += row[j];
                row.splice(j + 1, 1);
                moved = true; // Có gộp là có biến động
            }
        }
        
        // Fill lại số 0
        while (row.length < 4) row.push(0);

        // So sánh với hàng cũ xem có thay đổi vị trí không
        for (let j = 0; j < 4; j++) {
            if (newBoard[i][j] !== row[j]) {
                newBoard[i][j] = row[j];
                moved = true;
            }
        }
    }
    return { board: newBoard, score, moved };
};

// Hàm di chuyển tổng quát
export const makeMove = (b: Board, dir: Direction) => {
    let tempB = cloneBoard(b);
    if (dir === 1) tempB = rotate180(tempB);
    else if (dir === 2) tempB = rotateLeft(tempB);
    else if (dir === 3) tempB = rotateRight(tempB);

    const result = moveLeftLogic(tempB);

    // Xoay ngược lại
    if (dir === 1) result.board = rotate180(result.board);
    else if (dir === 2) result.board = rotateRight(result.board);
    else if (dir === 3) result.board = rotateLeft(result.board);

    return result;
};

export const getEmptyCells = (b: Board) => {
    const cells = [];
    for(let r=0; r<4; r++) for(let c=0; c<4; c++) if(b[r][c]===0) cells.push({r,c});
    return cells;
}