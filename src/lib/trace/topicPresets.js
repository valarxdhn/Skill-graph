const TOPIC_PRESET_GROUPS = [
  {
    match: ["linked list", "linked-list"],
    presets: [
      {
        id: "ll-traverse",
        label: "Traverse List",
        code: [
          "let n3 = { val: 30, next: null };",
          "let n2 = { val: 20, next: n3 };",
          "let head = { val: 10, next: n2 };",
          "let curr = head;",
          "while (curr !== null) {",
          "  console.log(curr.val);",
          "  curr = curr.next;",
          "}",
        ].join("\n"),
      },
      {
        id: "ll-insert-head",
        label: "Insert at Head",
        code: [
          "let n2 = { val: 20, next: null };",
          "let head = { val: 10, next: n2 };",
          "let newNode = { val: 5, next: head };",
          "head = newNode;",
          "console.log(head.val);",
          "console.log(head.next.val);",
        ].join("\n"),
      },
      {
        id: "ll-reverse",
        label: "Reverse List",
        code: [
          "let n3 = { val: 30, next: null };",
          "let n2 = { val: 20, next: n3 };",
          "let head = { val: 10, next: n2 };",
          "let prev = null;",
          "let curr = head;",
          "while (curr !== null) {",
          "  let nextNode = curr.next;",
          "  curr.next = prev;",
          "  prev = curr;",
          "  curr = nextNode;",
          "}",
          "head = prev;",
          "console.log(head.val);",
        ].join("\n"),
      },
    ],
  },
  {
    match: ["stack"],
    presets: [
      {
        id: "stack-lifo",
        label: "Push & Pop (LIFO)",
        code: [
          "let stack = [];",
          "stack.push(10);",
          "stack.push(20);",
          "stack.push(30);",
          "let top = stack.pop();",
          "console.log(top);",
          "console.log(stack.length);",
        ].join("\n"),
      },
      {
        id: "stack-reverse",
        label: "Reverse with Stack",
        code: [
          "let input = [1, 2, 3];",
          "let stack = [];",
          "for (let i = 0; i < input.length; i++) {",
          "  stack.push(input[i]);",
          "}",
          "let reversed = [];",
          "while (stack.length > 0) {",
          "  reversed.push(stack.pop());",
          "}",
          "console.log(reversed);",
        ].join("\n"),
      },
    ],
  },
  {
    match: ["queue", "fifo"],
    presets: [
      {
        id: "queue-fifo",
        label: "Enqueue & Dequeue (FIFO)",
        code: [
          "let queue = [];",
          "queue.push(10);",
          "queue.push(20);",
          "queue.push(30);",
          "let first = queue.shift();",
          "console.log(first);",
          "console.log(queue);",
        ].join("\n"),
      },
    ],
  },
  {
    match: ["tree", "bst"],
    presets: [
      {
        id: "tree-bst",
        label: "BST Search",
        code: [
          "let left = { val: 5, left: null, right: null };",
          "let right = { val: 15, left: null, right: null };",
          "let root = { val: 10, left: left, right: right };",
          "let target = 15;",
          "let curr = root;",
          "while (curr !== null) {",
          "  if (curr.val === target) {",
          "    console.log(curr.val);",
          "    curr = null;",
          "  } else if (target < curr.val) {",
          "    curr = curr.left;",
          "  } else {",
          "    curr = curr.right;",
          "  }",
          "}",
        ].join("\n"),
      },
    ],
  },
  {
    match: ["graph", "bfs", "dfs"],
    presets: [
      {
        id: "graph-bfs",
        label: "BFS Queue Traversal",
        code: [
          "let visited = [];",
          "let queue = [0];",
          "while (queue.length > 0) {",
          "  let node = queue.shift();",
          "  visited.push(node);",
          "  if (node === 0) {",
          "    queue.push(1);",
          "    queue.push(2);",
          "  }",
          "}",
          "console.log(visited);",
        ].join("\n"),
      },
    ],
  },
  {
    match: ["sort", "bubble", "selection", "insertion"],
    presets: [
      {
        id: "sort-bubble",
        label: "Bubble Sort",
        code: [
          "let arr = [5, 2, 4, 1];",
          "for (let i = 0; i < arr.length - 1; i++) {",
          "  for (let j = 0; j < arr.length - 1 - i; j++) {",
          "    if (arr[j] > arr[j + 1]) {",
          "      let temp = arr[j];",
          "      arr[j] = arr[j + 1];",
          "      arr[j + 1] = temp;",
          "    }",
          "  }",
          "}",
          "console.log(arr);",
        ].join("\n"),
      },
      {
        id: "sort-selection",
        label: "Selection Sort",
        code: [
          "let arr = [7, 3, 5, 2];",
          "for (let i = 0; i < arr.length - 1; i++) {",
          "  let minIdx = i;",
          "  for (let j = i + 1; j < arr.length; j++) {",
          "    if (arr[j] < arr[minIdx]) {",
          "      minIdx = j;",
          "    }",
          "  }",
          "  let tmp = arr[i];",
          "  arr[i] = arr[minIdx];",
          "  arr[minIdx] = tmp;",
          "}",
          "console.log(arr);",
        ].join("\n"),
      },
    ],
  },
  {
    match: ["binary search", "search"],
    presets: [
      {
        id: "search-binary",
        label: "Binary Search",
        code: [
          "let arr = [2, 5, 8, 12, 16];",
          "let target = 12;",
          "let low = 0;",
          "let high = arr.length - 1;",
          "while (low <= high) {",
          "  let mid = (low + high - ((low + high) % 2)) / 2;",
          "  if (arr[mid] === target) {",
          "    console.log(mid);",
          "    low = high + 1;",
          "  } else if (arr[mid] < target) {",
          "    low = mid + 1;",
          "  } else {",
          "    high = mid - 1;",
          "  }",
          "}",
        ].join("\n"),
      },
      {
        id: "search-linear",
        label: "Linear Search",
        code: [
          "let arr = [4, 9, 2, 7];",
          "let target = 2;",
          "let found = -1;",
          "for (let i = 0; i < arr.length; i++) {",
          "  if (arr[i] === target) {",
          "    found = i;",
          "  }",
          "}",
          "console.log(found);",
        ].join("\n"),
      },
    ],
  },
  {
    match: ["recurs", "factorial", "fibonacci"],
    presets: [
      {
        id: "rec-factorial",
        label: "Factorial Recursion",
        code: [
          "function fact(n) {",
          "  if (n <= 1) return 1;",
          "  return n * fact(n - 1);",
          "}",
          "let result = fact(4);",
          "console.log(result);",
        ].join("\n"),
      },
      {
        id: "rec-countdown",
        label: "Recursive Countdown",
        code: [
          "function countDown(n) {",
          "  if (n <= 0) return 0;",
          "  console.log(n);",
          "  return countDown(n - 1);",
          "}",
          "countDown(3);",
        ].join("\n"),
      },
    ],
  },
  {
    match: ["array"],
    presets: [
      {
        id: "arr-traversal",
        label: "Array Traversal & Sum",
        code: [
          "let nums = [2, 4, 6, 8];",
          "let sum = 0;",
          "for (let i = 0; i < nums.length; i++) {",
          "  sum += nums[i];",
          "}",
          "console.log(sum);",
        ].join("\n"),
      },
      {
        id: "arr-max",
        label: "Find Maximum",
        code: [
          "let nums = [3, 9, 4, 12, 7];",
          "let maxVal = nums[0];",
          "for (let i = 1; i < nums.length; i++) {",
          "  if (nums[i] > maxVal) {",
          "    maxVal = nums[i];",
          "  }",
          "}",
          "console.log(maxVal);",
        ].join("\n"),
      },
    ],
  },
];

function buildGenericTopicStarter(topic) {
  const clean = String(topic || "Concept").replace(/["`\\]/g, "").trim() || "Concept";
  return [
    `// Topic: ${clean}`,
    `let topicName = "${clean}";`,
    "let steps = [1, 2, 3];",
    "let completed = 0;",
    "for (let i = 0; i < steps.length; i++) {",
    "  completed += 1;",
    "}",
    "console.log(topicName);",
    "console.log(completed);",
  ].join("\n");
}

export function getTopicCodePresets(topic = "") {
  const lower = String(topic || "").toLocaleLowerCase().trim();
  for (const group of TOPIC_PRESET_GROUPS) {
    if (group.match.some((kw) => lower.includes(kw))) {
      return {
        defaultCode: group.presets[0].code,
        presets: group.presets,
      };
    }
  }

  const starter = buildGenericTopicStarter(topic);
  return {
    defaultCode: starter,
    presets: [
      {
        id: "topic-starter",
        label: `${String(topic || "Concept").trim() || "Concept"} Starter`,
        code: starter,
      },
    ],
  };
}
