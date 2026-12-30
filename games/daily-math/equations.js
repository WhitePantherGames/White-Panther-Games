function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function generateDailyEquation(dayIndex, cols) {
  const rand = seededRandom(dayIndex * 7919 + cols * 104729);
  const ops = ["+", "-", "*", "/"];

  for (let attempt = 0; attempt < 5000; attempt++) {
    let expr = "";
    let val = NaN;
    if (cols === 5) {
      // Single-digit equations (e.g., 4+5=9, 9-3=6, 2*4=8, 8/2=4)
      const op = ops[Math.floor(rand() * 4)];
      if (op === "+") {
        const a = Math.floor(rand() * 8) + 1;
        const b = Math.floor(rand() * (9 - a)) + 1;
        expr = `${a}+${b}`;
        val = a + b;
      } else if (op === "-") {
        const a = Math.floor(rand() * 8) + 2;
        const b = Math.floor(rand() * (a - 1)) + 1;
        expr = `${a}-${b}`;
        val = a - b;
      } else if (op === "*") {
        const a = Math.floor(rand() * 4) + 2;
        const b = Math.floor(rand() * 4) + 2;
        expr = `${a}*${b}`;
        val = a * b;
      } else {
        const b = Math.floor(rand() * 4) + 2;
        const res = Math.floor(rand() * 4) + 2;
        expr = `${b * res}/${b}`;
        val = res;
      }
    } else if (cols === 6) {
      const op = ops[Math.floor(rand() * 4)];
      if (op === "+") {
        const a = Math.floor(rand() * 79) + 10;
        const b = Math.floor(rand() * (89 - a)) + 10;
        expr = `${a}+${b}`;
        val = a + b;
      } else if (op === "-") {
        const a = Math.floor(rand() * 80) + 19;
        const b = Math.floor(rand() * (a - 10)) + 10;
        expr = `${a}-${b}`;
        val = a - b;
      } else if (op === "*") {
        const a = Math.floor(rand() * 18) + 11;
        const b = Math.floor(rand() * 8) + 2;
        expr = `${a}*${b}`;
        val = a * b;
      } else {
        const b = Math.floor(rand() * 11) + 4;
        const res = Math.floor(rand() * 8) + 2;
        expr = `${b * res}/${b}`;
        val = res;
      }
    } else {
      const pattern = Math.floor(rand() * 3);
      if (pattern === 0) {
        const a = Math.floor(rand() * 89) + 10;
        const b = Math.floor(rand() * 89) + 10;
        const op = ops[Math.floor(rand() * 3)];
        expr = `${a}${op}${b}`;
        val = op === "+" ? a + b : op === "-" ? a - b : a * b;
      } else if (pattern === 1) {
        const b = Math.floor(rand() * 20) + 4;
        const res = Math.floor(rand() * 25) + 4;
        expr = `${b * res}/${b}`;
        val = res;
      } else {
        const a = Math.floor(rand() * 19) + 2;
        const b = Math.floor(rand() * 19) + 2;
        const c = Math.floor(rand() * 19) + 1;
        const op1 = ops[Math.floor(rand() * 3)];
        const op2 = ops[Math.floor(rand() * 2)];
        expr = `${a}${op1}${b}${op2}${c}`;
        val = Function(`"use strict"; return (${expr})`)();
      }
    }

    if (Number.isInteger(val) && val >= 0) {
      const full = `${expr}=${val}`;
      if (full.length === cols) return full;
    }
  }
  return cols === 5 ? "4+5=9" : cols === 6 ? "15+27=42" : "12+34=46";
}

