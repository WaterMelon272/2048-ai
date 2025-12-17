"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Board, makeMove, getEmptyCells } from "@/lib/gameLogic";

const COLORS: Record<number, string> = {
  0: "#cdc1b4", 2: "#eee4da", 4: "#ede0c8", 8: "#f2b179",
  16: "#f59563", 32: "#f67c5f", 64: "#f65e3b", 128: "#edcf72",
  256: "#edcc61", 512: "#edc850", 1024: "#edc53f", 2048: "#edc22e"
};

export default function Home() {
  const [board, setBoard] = useState<Board>(Array.from({ length: 4 }, () => Array(4).fill(0)));
  const [score, setScore] = useState(0);
  const [isAI, setIsAI] = useState(false);
  
  // Dùng Ref để giữ trạng thái board mới nhất cho AI loop mà không cần dependency
  const boardRef = useRef(board);
  useEffect(() => { boardRef.current = board; }, [board]);

  const addRandom = useCallback((b: Board) => {
    const empty = getEmptyCells(b);
    if (empty.length) {
      const { r, c } = empty[Math.floor(Math.random() * empty.length)];
      b[r][c] = Math.random() < 0.9 ? 2 : 4;
    }
  }, []);

  const initGame = useCallback(() => {
    const newBoard = Array.from({ length: 4 }, () => Array(4).fill(0)) as Board;
    addRandom(newBoard);
    addRandom(newBoard);
    setBoard(newBoard);
    setScore(0);
    setIsAI(false);
  }, [addRandom]);

  // Init game lúc đầu
  useEffect(() => { initGame(); }, [initGame]);

  const handleMove = useCallback((dir: 0 | 1 | 2 | 3) => {
    setBoard((prev) => {
      const { board: nextBoard, score: addedScore, moved } = makeMove(prev, dir);
      if (moved) {
        setScore((s) => s + addedScore);
        addRandom(nextBoard);
        return nextBoard;
      }
      return prev;
    });
  }, [addRandom]);

  // --- LOGIC NGƯỜI CHƠI (MANUAL) ---
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // Nếu AI đang bật thì người chơi không can thiệp được (trừ phím tắt tắt AI)
      if (isAI) return;

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault(); // Chặn cuộn trang
      }

      switch (e.key) {
        case "ArrowLeft": handleMove(0); break;
        case "ArrowRight": handleMove(1); break;
        case "ArrowUp": handleMove(2); break;
        case "ArrowDown": handleMove(3); break;
        case "r": case "R": initGame(); break; 
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isAI, handleMove, initGame]); // Dependency quan trọng: isAI thay đổi -> update lại listener

  // --- LOGIC AI (LOOP) ---
  useEffect(() => {
    if (!isAI) return;

    let timer: NodeJS.Timeout;

    const runAITurn = async () => {
      try {
        // Lấy board từ ref để đảm bảo luôn là board mới nhất
        const currentBoard = boardRef.current;

        const res = await fetch("/api/ai-move", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ board: currentBoard }),
        });
        
        const data = await res.json();
        
        if (data.move !== null && data.move !== undefined) {
          handleMove(data.move);
          // Gọi đệ quy nước tiếp theo sau 100ms (tạo độ trễ tự nhiên)
          timer = setTimeout(runAITurn, 100);
        } else {
          // AI bó tay hoặc Game Over
          setIsAI(false);
        }
      } catch (err) {
        console.error("AI Error:", err);
        setIsAI(false);
      }
    };

    // Bắt đầu chạy
    runAITurn();

    return () => clearTimeout(timer);
  }, [isAI, handleMove]); // Chỉ chạy lại khi bật/tắt AI

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#faf8ef] font-sans">
      <div className="w-[420px] p-4">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-5xl font-bold text-[#776e65]">2048</h1>
          <div className="bg-[#bbada0] p-3 rounded-md text-white min-w-[100px] text-center">
            <div className="text-xs uppercase text-[#eee4da] font-bold">Score</div>
            <div className="text-2xl font-bold">{score}</div>
          </div>
        </div>

        {/* Board: Kích thước cố định, không overlays */}
        <div className="bg-[#bbada0] p-3 rounded-lg w-[370px] h-[370px] grid grid-cols-4 grid-rows-4 gap-3 mx-auto">
          {board.map((row, i) =>
            row.map((val, j) => (
              <div
                key={`${i}-${j}`}
                className="w-full h-full rounded-md flex items-center justify-center font-bold select-none transition-all duration-100"
                style={{
                  backgroundColor: val === 0 ? COLORS[0] : (COLORS[val] || "#3c3a32"),
                  color: val <= 4 ? "#776e65" : "#f9f6f2",
                  fontSize: val > 1000 ? "24px" : val > 100 ? "32px" : "40px",
                }}
              >
                {val !== 0 ? val : ""}
              </div>
            ))
          )}
        </div>

        {/* Controls */}
        <div className="mt-8 flex gap-4 justify-center">
          <button
            onClick={() => setIsAI(!isAI)}
            className={`px-6 py-3 rounded text-white font-bold text-lg shadow transition-colors w-40 ${
              isAI ? "bg-red-500 hover:bg-red-600" : "bg-blue-500 hover:bg-blue-600"
            }`}
          >
            {isAI ? "Stop AI" : "AI Play"}
          </button>
          
          <button
            onClick={initGame}
            className="px-6 py-3 rounded bg-[#8f7a66] hover:bg-[#7f6a56] text-white font-bold text-lg shadow transition-colors"
          >
            Restart
          </button>
        </div>

        <div className="mt-4 text-center text-gray-400 text-sm">
            {isAI ? "AI is playing..." : "Use Arrow keys to play"}
        </div>
      </div>
    </main>
  );
}