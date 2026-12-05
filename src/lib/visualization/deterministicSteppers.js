export function buildBinarySearchFrames(input = [2, 5, 8, 12, 16, 23, 38], target = 16) {
  const arr = [...input].sort((a, b) => a - b);
  const frames = [];
  let low = 0;
  let high = arr.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const val = arr[mid];
    frames.push({
      label: `Check mid index ${mid} (value ${val})`,
      variables: { low, high, mid, target, current: val },
      items: [...arr],
      activeIndexes: [mid],
      explanation:
        val === target
          ? `Found target ${target} at index ${mid}.`
          : val < target
            ? `${val} < ${target}, so search the right half (low = ${mid + 1}).`
            : `${val} > ${target}, so search the left half (high = ${mid - 1}).`,
      output: val === target ? `Found at index ${mid}` : "",
    });
    if (val === target) break;
    if (val < target) low = mid + 1;
    else high = mid - 1;
  }

  return { type: "searching", frames };
}

export function buildBubbleSortFrames(input = [8, 3, 6, 2, 5]) {
  const arr = [...input];
  const frames = [
    {
      label: "Initial unsorted array",
      variables: { pass: 0 },
      items: [...arr],
      activeIndexes: [],
      explanation: "Start comparing adjacent pairs from left to right.",
      output: "",
    },
  ];

  for (let i = 0; i < arr.length - 1; i += 1) {
    let swapped = false;
    for (let j = 0; j < arr.length - 1 - i; j += 1) {
      const shouldSwap = arr[j] > arr[j + 1];
      frames.push({
        label: `Compare index ${j} (${arr[j]}) and ${j + 1} (${arr[j + 1]})`,
        variables: { pass: i + 1, j, swapped: shouldSwap },
        items: [...arr],
        activeIndexes: [j, j + 1],
        explanation: shouldSwap
          ? `${arr[j]} > ${arr[j + 1]}: swap elements.`
          : `${arr[j]} <= ${arr[j + 1]}: keep order.`,
        output: "",
      });
      if (shouldSwap) {
        const tmp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = tmp;
        swapped = true;
      }
      if (frames.length >= 15) break;
    }
    if (!swapped || frames.length >= 15) break;
  }

  frames.push({
    label: "Sorted result",
    variables: { done: true },
    items: [...arr],
    activeIndexes: [],
    explanation: "Array is now in ascending order.",
    output: `[${arr.join(", ")}]`,
  });

  return { type: "sorting", frames };
}

export function buildLinkedListTraverseFrames(values = [10, 20, 30, 40]) {
  const frames = values.map((val, idx) => ({
    label: `Visit node ${idx} (val: ${val})`,
    variables: { head: values[0], curr: val, next: values[idx + 1] ?? null },
    items: [...values],
    activeIndexes: [idx],
    explanation:
      idx < values.length - 1
        ? `curr points to ${val}; advance curr = curr.next (${values[idx + 1]}).`
        : `curr points to ${val}; curr.next is null, traversal ends.`,
    output: values.slice(0, idx + 1).join(" -> "),
  }));
  return { type: "linked-list", frames };
}

export function buildLinkedListInsertHeadFrames() {
  return {
    type: "linked-list",
    frames: [
      {
        label: "Existing list",
        variables: { head: 10 },
        items: [10, 20, 30],
        activeIndexes: [0],
        explanation: "head currently points to node 10.",
        output: "",
      },
      {
        label: "Create newNode (5) and link newNode.next = head",
        variables: { head: 10, newNode: 5 },
        items: [5, 10, 20, 30],
        activeIndexes: [0, 1],
        explanation: "newNode (5) points to the previous head (10).",
        output: "",
      },
      {
        label: "Update head = newNode",
        variables: { head: 5 },
        items: [5, 10, 20, 30],
        activeIndexes: [0],
        explanation: "head now points to 5 in O(1) time.",
        output: "5 -> 10 -> 20 -> 30",
      },
    ],
  };
}

export function buildStackFrames() {
  return {
    type: "stack",
    frames: [
      { label: "Push 10", variables: { top: 10, size: 1 }, items: [10], activeIndexes: [0], explanation: "10 is pushed onto the empty stack.", output: "" },
      { label: "Push 20", variables: { top: 20, size: 2 }, items: [10, 20], activeIndexes: [1], explanation: "20 becomes the new top element.", output: "" },
      { label: "Push 30", variables: { top: 30, size: 3 }, items: [10, 20, 30], activeIndexes: [2], explanation: "30 is pushed on top.", output: "" },
      { label: "Pop top (30)", variables: { popped: 30, top: 20, size: 2 }, items: [10, 20], activeIndexes: [1], explanation: "Last In, First Out: 30 is removed first.", output: "30" },
    ],
  };
}

export function buildQueueFrames() {
  return {
    type: "queue",
    frames: [
      { label: "Enqueue 10", variables: { front: 10, rear: 10 }, items: [10], activeIndexes: [0], explanation: "10 enters the queue.", output: "" },
      { label: "Enqueue 20", variables: { front: 10, rear: 20 }, items: [10, 20], activeIndexes: [1], explanation: "20 joins at the rear.", output: "" },
      { label: "Enqueue 30", variables: { front: 10, rear: 30 }, items: [10, 20, 30], activeIndexes: [2], explanation: "30 joins at the rear.", output: "" },
      { label: "Dequeue front (10)", variables: { dequeued: 10, front: 20 }, items: [20, 30], activeIndexes: [0], explanation: "First In, First Out: 10 leaves from the front.", output: "10" },
    ],
  };
}

export function buildTreeBstFrames() {
  const nodes = [
    { id: "10", label: "10", parentId: null },
    { id: "5", label: "5", parentId: "10" },
    { id: "15", label: "15", parentId: "10" },
    { id: "2", label: "2", parentId: "5" },
    { id: "12", label: "12", parentId: "15" },
  ];
  return {
    type: "tree",
    frames: [
      { label: "Start at root (10), target = 12", variables: { curr: 10, target: 12 }, nodes, items: [], activeIndexes: [0], explanation: "12 > 10, move to right child.", output: "" },
      { label: "Visit node (15)", variables: { curr: 15, target: 12 }, nodes, items: [], activeIndexes: [2], explanation: "12 < 15, move to left child.", output: "" },
      { label: "Found target (12)", variables: { curr: 12, target: 12 }, nodes, items: [], activeIndexes: [4], explanation: "12 === 12: target found in BST.", output: "Found 12" },
    ],
  };
}

export function buildGraphBfsFrames() {
  const nodes = [
    { id: "A", label: "A" },
    { id: "B", label: "B" },
    { id: "C", label: "C" },
    { id: "D", label: "D" },
  ];
  const edges = [
    { from: "A", to: "B" },
    { from: "A", to: "C" },
    { from: "B", to: "D" },
  ];
  return {
    type: "graph",
    frames: [
      { label: "Visit A", variables: { queue: "[B, C]", visited: "[A]" }, nodes, edges, items: [], activeIndexes: [0], explanation: "Start BFS at A and enqueue neighbors B, C.", output: "A" },
      { label: "Visit B", variables: { queue: "[C, D]", visited: "[A, B]" }, nodes, edges, items: [], activeIndexes: [1], explanation: "Dequeue B and enqueue neighbor D.", output: "A -> B" },
      { label: "Visit C & D", variables: { queue: "[]", visited: "[A, B, C, D]" }, nodes, edges, items: [], activeIndexes: [2, 3], explanation: "Complete breadth-first traversal.", output: "A -> B -> C -> D" },
    ],
  };
}

export function buildRecursionFrames() {
  return {
    type: "recursion",
    frames: [
      { label: "Call fact(3)", variables: { n: 3 }, items: ["fact(3)"], activeIndexes: [0], explanation: "Push fact(3) onto call stack.", output: "" },
      { label: "Call fact(2)", variables: { n: 2 }, items: ["fact(3)", "fact(2)"], activeIndexes: [1], explanation: "Push fact(2) onto call stack.", output: "" },
      { label: "Base case fact(1) -> 1", variables: { n: 1, returnVal: 1 }, items: ["fact(3)", "fact(2)", "fact(1)"], activeIndexes: [2], explanation: "Base case reached; return 1.", output: "" },
      { label: "Unwind fact(2) -> 2", variables: { returnVal: 2 }, items: ["fact(3)", "fact(2)"], activeIndexes: [1], explanation: "2 * 1 = 2.", output: "" },
      { label: "Unwind fact(3) -> 6", variables: { returnVal: 6 }, items: ["fact(3)"], activeIndexes: [0], explanation: "3 * 2 = 6.", output: "6" },
    ],
  };
}

export function buildArrayTraversalFrames(items = [10, 20, 30, 40]) {
  let sum = 0;
  const frames = items.map((val, idx) => {
    sum += val;
    return {
      label: `Index ${idx} (value ${val})`,
      variables: { i: idx, current: val, sum },
      items: [...items],
      activeIndexes: [idx],
      explanation: `Add nums[${idx}] (${val}) to sum -> ${sum}.`,
      output: `sum = ${sum}`,
    };
  });
  return { type: "array", frames };
}

export function getTopicVisualPresets(topic = "") {
  const lower = String(topic || "").toLocaleLowerCase();
  if (lower.includes("linked list") || lower.includes("linked-list")) {
    return {
      defaultPresetId: "linked-list-traverse",
      presets: [
        { id: "linked-list-traverse", label: "Traverse List" },
        { id: "linked-list-insert", label: "Insert at Head" },
      ],
    };
  }
  if (lower.includes("stack")) {
    return {
      defaultPresetId: "stack-lifo",
      presets: [{ id: "stack-lifo", label: "Push & Pop (LIFO)" }],
    };
  }
  if (lower.includes("queue")) {
    return {
      defaultPresetId: "queue-fifo",
      presets: [{ id: "queue-fifo", label: "Enqueue & Dequeue (FIFO)" }],
    };
  }
  if (lower.includes("tree") || lower.includes("bst")) {
    return {
      defaultPresetId: "tree-bst",
      presets: [{ id: "tree-bst", label: "BST Search" }],
    };
  }
  if (lower.includes("graph") || lower.includes("bfs") || lower.includes("dfs")) {
    return {
      defaultPresetId: "graph-bfs",
      presets: [{ id: "graph-bfs", label: "BFS Traversal" }],
    };
  }
  if (lower.includes("sort")) {
    return {
      defaultPresetId: "bubble-sort",
      presets: [
        { id: "bubble-sort", label: "Bubble Sort" },
        { id: "binary-search", label: "Binary Search" },
      ],
    };
  }
  if (lower.includes("recurs")) {
    return {
      defaultPresetId: "recursion-factorial",
      presets: [{ id: "recursion-factorial", label: "Factorial Call Stack" }],
    };
  }
  if (lower.includes("search")) {
    return {
      defaultPresetId: "binary-search",
      presets: [{ id: "binary-search", label: "Binary Search" }],
    };
  }
  return {
    defaultPresetId: "array-traversal",
    presets: [
      { id: "array-traversal", label: "Array Traversal" },
      { id: "binary-search", label: "Binary Search" },
    ],
  };
}

export function buildDeterministicDemo(kind = "binary-search") {
  switch (kind) {
    case "bubble-sort":
      return buildBubbleSortFrames();
    case "linked-list-traverse":
      return buildLinkedListTraverseFrames();
    case "linked-list-insert":
      return buildLinkedListInsertHeadFrames();
    case "stack-lifo":
      return buildStackFrames();
    case "queue-fifo":
      return buildQueueFrames();
    case "tree-bst":
      return buildTreeBstFrames();
    case "graph-bfs":
      return buildGraphBfsFrames();
    case "recursion-factorial":
      return buildRecursionFrames();
    case "array-traversal":
      return buildArrayTraversalFrames();
    default:
      return buildBinarySearchFrames();
  }
}
