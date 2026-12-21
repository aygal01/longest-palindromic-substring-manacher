// Longest palindromic substring length, one answer per input line.
//
// Input contract (from the bounty rules):
//   - The single file /input/<id>.in holds the test case; the answers go to
//     /output/<id>.out with the same <id>.
//   - Every line ends with LF, including the last one, so the empty piece
//     after the final LF is not a line. Empty lines inside the file are
//     real lines and their answer is 0.
//   - Characters are printable ASCII (codes 32-126), so one character is
//     one byte. Case, spaces and punctuation all count exactly as written:
//     nothing is folded, trimmed or dropped.
//
// Algorithm: Manacher's algorithm, linear time per line. It is run directly
// on the raw bytes with the odd-radius (d1) and even-radius (d2) arrays,
// so no separator/sentinel characters are needed -- important here because
// lines may themselves contain characters like ^, # and $ that the classic
// transformed-string version uses as markers.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Radius scratch space, grown on demand and reused across lines so the
// 20,000-short-lines case does not allocate two arrays per line.
let oddRadii = new Int32Array(1024);
let evenRadii = new Int32Array(1024);

function ensureCapacity(n: number): void {
  if (oddRadii.length < n) {
    oddRadii = new Int32Array(n);
    evenRadii = new Int32Array(n);
  }
}

// Length of the longest palindromic substring of bytes[start..end).
function longestPalindrome(bytes: Buffer, start: number, end: number): number {
  const n = end - start;
  if (n <= 1) return n; // empty line -> 0, single character -> 1
  ensureCapacity(n);

  let best = 1;

  // Odd-length palindromes: oddRadii[i] is the number of palindromes
  // centred at i, i.e. the longest has length 2 * oddRadii[i] - 1.
  // [left, right] is the rightmost-reaching palindrome found so far.
  let left = 0;
  let right = -1;
  for (let i = 0; i < n; i++) {
    let k = i > right ? 1 : Math.min(oddRadii[left + right - i], right - i + 1);
    while (
      i - k >= 0 &&
      i + k < n &&
      bytes[start + i - k] === bytes[start + i + k]
    ) {
      k++;
    }
    oddRadii[i] = k;
    if (2 * k - 1 > best) best = 2 * k - 1;
    if (i + k - 1 > right) {
      left = i - k + 1;
      right = i + k - 1;
    }
  }
  if (best === n) return best;

  // Even-length palindromes: evenRadii[i] is the number of palindromes
  // centred between i - 1 and i, i.e. the longest has length
  // 2 * evenRadii[i].
  left = 0;
  right = -1;
  for (let i = 0; i < n; i++) {
    let k = i > right ? 0 : Math.min(evenRadii[left + right - i + 1], right - i + 1);
    while (
      i - k - 1 >= 0 &&
      i + k < n &&
      bytes[start + i - k - 1] === bytes[start + i + k]
    ) {
      k++;
    }
    evenRadii[i] = k;
    if (2 * k > best) best = 2 * k;
    if (i + k - 1 > right) {
      left = i - k;
      right = i + k - 1;
    }
  }

  return best;
}

function main(): void {
  // The grader runs this with no arguments: input in /input, answers in
  // /output. The kit's local grading (grade-local --driver process) instead
  // points MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR at its scratch folders,
  // and the optional directory arguments exist so the program can be
  // exercised directly against the kit's public examples.
  const inputDir = process.argv[2] ?? process.env.MAKEFUN_INPUT_DIR ?? "/input";
  const outputDir = process.argv[3] ?? process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

  const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
  if (inputName === undefined) {
    throw new Error(`no .in file found in ${inputDir}`);
  }
  const id = inputName.slice(0, -".in".length);
  const bytes = readFileSync(join(inputDir, inputName));

  const answers: string[] = [];
  let lineStart = 0;
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === 0x0a) {
      // LF terminates a line; the line is bytes[lineStart..i), which is
      // empty for a blank line and keeps any spaces exactly as written.
      answers.push(String(longestPalindrome(bytes, lineStart, i)));
      lineStart = i + 1;
    }
  }
  // The rules guarantee a trailing LF, so normally lineStart lands exactly
  // on bytes.length and there is no extra line. If a file ever lacked the
  // final LF, treat the remaining bytes as one last line rather than
  // silently dropping it.
  if (lineStart < bytes.length) {
    answers.push(String(longestPalindrome(bytes, lineStart, bytes.length)));
  }

  mkdirSync(outputDir, { recursive: true });
  const text = answers.length === 0 ? "" : answers.join("\n") + "\n";
  writeFileSync(join(outputDir, `${id}.out`), text);
}

main();
