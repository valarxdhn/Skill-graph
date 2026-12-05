import { executeControlledTrace } from "../trace/traceEngine.js";

const ALIAS_MAP = {
  "variable": "variables",
  "variables-and-scope": "variables",
  "data-type": "data-types",
  "types": "data-types",
  "conditional": "conditionals",
  "if-else": "conditionals",
  "loop": "loops",
  "for-loop": "loops",
  "while-loop": "loops",
  "function": "functions",
  "recursion-basics": "recursion",
  "oop": "oop-basics",
  "object-oriented-programming": "oop-basics",
  "error-handling-exceptions": "error-handling",
  "try-catch": "error-handling",
  "array": "arrays",
  "string": "strings",
  "linked-list": "linked-lists",
  "stack": "stacks-queues",
  "stacks": "stacks-queues",
  "queue": "stacks-queues",
  "queues": "stacks-queues",
  "hash-table": "hashing",
  "hash-map": "hashing",
  "bubble-sort": "sorting",
  "merge-sort": "sorting",
  "quick-sort": "sorting",
  "searching": "binary-search",
  "tree": "trees",
  "binary-tree": "trees",
  "bst": "trees",
  "graph": "graphs",
  "bfs": "graphs",
  "dfs": "graphs",
  "big-o": "complexity-analysis",
  "time-complexity": "complexity-analysis",
  "dbms": "dbms-concepts",
  "postgres": "postgresql",
  "rest": "rest-apis",
  "rest-api": "rest-apis",
  "os": "operating-systems",
  "networking": "computer-networks",
  "networks": "computer-networks",
  "js": "javascript",
  "c++": "cpp",
};

function slugifyTopic(topic = "") {
  return String(topic)
    .trim()
    .toLowerCase()
    .replace(/\+\+/g, "pp")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildTraceFrames(sourceCode, type, extraTransform) {
  const trace = executeControlledTrace(sourceCode, {
    language: "javascript",
    maxSteps: 60,
  });
  const frames = trace.events.map((ev, index) => {
    const dsValues = Object.values(ev.dataStructures || {});
    const defaultItems = dsValues[0] || [];
    const base = {
      label: `Line ${ev.line}: ${ev.operation}`,
      line: ev.line,
      variables: ev.variables || {},
      items: defaultItems,
      activeIndexes: [],
      explanation: ev.explanation,
      output: ev.output || "",
    };
    return extraTransform ? extraTransform(base, ev, index) : base;
  });
  return {
    type,
    sourceCode,
    frames,
  };
}

const JS_TRACE_CONCEPTS = {
  variables: {
    title: "Variables & Memory Binding",
    type: "memory-flow",
    sourceCode: [
      "let score = 10;",
      "let bonus = 5;",
      "score = score + bonus;",
      "let passed = score >= 15;",
    ].join("\n"),
    transform: (frame, ev) => ({
      ...frame,
      items: Object.entries(ev.variables || {}).map(([k, v]) => `${k} = ${v}`),
      activeIndexes: Object.keys(ev.variables || {}).length ? [Object.keys(ev.variables).length - 1] : [],
    }),
  },
  "data-types": {
    title: "Primitive & Reference Data Types",
    type: "memory-flow",
    sourceCode: [
      "let count = 42;",
      'let label = "SkillGraph";',
      "let ready = true;",
      "let nums = [1, 2, 3];",
    ].join("\n"),
    transform: (frame, ev) => ({
      ...frame,
      items: Object.entries(ev.variables || {}).map(([k, v]) => `${k} (${typeof v})`),
      activeIndexes: Object.keys(ev.variables || {}).length ? [Object.keys(ev.variables).length - 1] : [],
    }),
  },
  conditionals: {
    title: "Conditional Branching",
    type: "memory-flow",
    sourceCode: [
      "let temp = 32;",
      "let status = \"normal\";",
      "if (temp > 30) {",
      "  status = \"hot\";",
      "}",
    ].join("\n"),
    transform: (frame, ev) => ({
      ...frame,
      items: ["Check temp > 30", "Branch taken", `status = ${ev.variables?.status ?? "?"}`],
      activeIndexes: [ev.line >= 3 ? (ev.line === 4 ? 1 : 0) : 0],
    }),
  },
  loops: {
    title: "Loop Iteration",
    type: "array",
    sourceCode: [
      "let items = [10, 20, 30];",
      "let sum = 0;",
      "for (let i = 0; i < items.length; i++) {",
      "  sum = sum + items[i];",
      "}",
    ].join("\n"),
    transform: (frame, ev) => ({
      ...frame,
      activeIndexes: typeof ev.variables?.i === "number" && ev.variables.i < 3 ? [ev.variables.i] : [],
    }),
  },
  functions: {
    title: "Function Call & Return",
    type: "memory-flow",
    sourceCode: [
      "function double(x) {",
      "  return x * 2;",
      "}",
      "let n = 7;",
      "let result = double(n);",
    ].join("\n"),
    transform: (frame, ev) => ({
      ...frame,
      items: ["Define double(x)", "Set n = 7", "Call double(7)", "Return 14"],
      activeIndexes: [ev.line <= 2 ? 0 : ev.line === 4 ? 1 : 3],
      callStack: ev.line <= 2 ? ["global()", "double(x=7)"] : ["global()"],
    }),
  },
  recursion: {
    title: "Recursion Call Stack",
    type: "recursion",
    sourceCode: [
      "function fact(n) {",
      "  if (n <= 1) return 1;",
      "  return n * fact(n - 1);",
      "}",
      "let ans = fact(3);",
    ].join("\n"),
    transform: (frame, ev) => {
      const n = ev.variables?.n;
      const stack =
        typeof n === "number"
          ? Array.from({ length: Math.max(1, 4 - n) }, (_, idx) => `fact(${3 - idx})`)
          : ["fact(3)"];
      return {
        ...frame,
        items: stack,
        activeIndexes: [stack.length - 1],
        callStack: stack,
      };
    },
  },
  arrays: {
    title: "Array Indexing & Mutation",
    type: "array",
    sourceCode: [
      "let arr = [4, 8, 15, 16];",
      "arr[1] = 12;",
      "let pick = arr[2];",
    ].join("\n"),
    transform: (frame, ev) => ({
      ...frame,
      activeIndexes: ev.line === 2 ? [1] : ev.line === 3 ? [2] : [],
    }),
  },
  strings: {
    title: "String Character Traversal",
    type: "string",
    sourceCode: [
      "let chars = [\"C\", \"O\", \"D\", \"E\"];",
      "let count = 0;",
      "for (let i = 0; i < chars.length; i++) {",
      "  count = count + 1;",
      "}",
    ].join("\n"),
    transform: (frame, ev) => ({
      ...frame,
      activeIndexes: typeof ev.variables?.i === "number" && ev.variables.i < 4 ? [ev.variables.i] : [],
    }),
  },
  sorting: {
    title: "Bubble Sort",
    type: "sorting",
    sourceCode: [
      "let arr = [5, 2, 8, 1];",
      "for (let i = 0; i < arr.length; i++) {",
      "  for (let j = 0; j < arr.length - 1; j++) {",
      "    if (arr[j] > arr[j + 1]) {",
      "      let tmp = arr[j];",
      "      arr[j] = arr[j + 1];",
      "      arr[j + 1] = tmp;",
      "    }",
      "  }",
      "}",
    ].join("\n"),
    transform: (frame, ev) => ({
      ...frame,
      activeIndexes:
        typeof ev.variables?.j === "number" && ev.variables.j < 3
          ? [ev.variables.j, ev.variables.j + 1]
          : [],
    }),
  },
  "binary-search": {
    title: "Binary Search",
    type: "searching",
    sourceCode: [
      "let arr = [3, 7, 11, 18, 25, 31];",
      "let target = 25;",
      "let left = 0;",
      "let right = 5;",
      "let found = -1;",
      "while (left <= right && found === -1) {",
      "  let sum = left + right;",
      "  let mid = (sum - (sum % 2)) / 2;",
      "  if (arr[mid] === target) {",
      "    found = mid;",
      "  } else if (arr[mid] < target) {",
      "    left = mid + 1;",
      "  } else {",
      "    right = mid - 1;",
      "  }",
      "}",
    ].join("\n"),
    transform: (frame, ev) => ({
      ...frame,
      activeIndexes: typeof ev.variables?.mid === "number" ? [ev.variables.mid] : [],
    }),
  },
  javascript: {
    title: "JavaScript Execution & State",
    type: "array",
    sourceCode: [
      "let queue = [10, 20];",
      "queue[2] = 30;",
      "let total = queue[0] + queue[1] + queue[2];",
    ].join("\n"),
    transform: (frame, ev) => ({
      ...frame,
      activeIndexes: ev.line === 2 ? [2] : ev.line === 3 ? [0, 1, 2] : [],
    }),
  },
};

const DETERMINISTIC_CONCEPTS = {
  "linked-lists": {
    title: "Linked List Traversal & Insertion",
    visualization: {
      type: "linked-list",
      sourceCode: [
        "head = Node(10) -> Node(20) -> Node(30)",
        "curr = head",
        "while (curr !== null) {",
        "  visit(curr.val)",
        "  curr = curr.next",
        "}",
      ].join("\n"),
      frames: [
        {
          label: "Initialize head pointer",
          line: 1,
          nodes: [
            { id: "n1", label: "10" },
            { id: "n2", label: "20" },
            { id: "n3", label: "30" },
          ],
          activeIndexes: [0],
          variables: { head: "Node(10)", curr: "null" },
          explanation: "Each node stores a value and a next reference.",
          output: "",
        },
        {
          label: "Point curr to head",
          line: 2,
          nodes: [
            { id: "n1", label: "10" },
            { id: "n2", label: "20" },
            { id: "n3", label: "30" },
          ],
          activeIndexes: [0],
          variables: { head: "Node(10)", curr: "Node(10)" },
          explanation: "Traversal starts at the head node without shifting memory.",
          output: "10",
        },
        {
          label: "Advance curr = curr.next",
          line: 5,
          nodes: [
            { id: "n1", label: "10" },
            { id: "n2", label: "20" },
            { id: "n3", label: "30" },
          ],
          activeIndexes: [1],
          variables: { head: "Node(10)", curr: "Node(20)" },
          explanation: "Follow the pointer from Node(10) to Node(20).",
          output: "10 -> 20",
        },
        {
          label: "Reach tail Node(30)",
          line: 4,
          nodes: [
            { id: "n1", label: "10" },
            { id: "n2", label: "20" },
            { id: "n3", label: "30" },
          ],
          activeIndexes: [2],
          variables: { head: "Node(10)", curr: "Node(30)" },
          explanation: "After Node(30), curr.next is null and the loop terminates.",
          output: "10 -> 20 -> 30",
        },
      ],
    },
  },
  "stacks-queues": {
    title: "Stack (LIFO) & Queue (FIFO)",
    visualization: {
      type: "stack",
      sourceCode: [
        "stack = []",
        "stack.push('A')",
        "stack.push('B')",
        "top = stack.pop()",
      ].join("\n"),
      frames: [
        {
          label: "Empty stack",
          line: 1,
          items: [],
          activeIndexes: [],
          variables: { size: 0, top: "null" },
          explanation: "Start with an empty LIFO stack.",
          output: "",
        },
        {
          label: "Push 'A'",
          line: 2,
          items: ["A"],
          activeIndexes: [0],
          variables: { size: 1, top: "A" },
          explanation: "'A' is placed at the top of the stack.",
          output: "",
        },
        {
          label: "Push 'B'",
          line: 3,
          items: ["A", "B"],
          activeIndexes: [1],
          variables: { size: 2, top: "B" },
          explanation: "'B' becomes the new top; 'A' waits below it.",
          output: "",
        },
        {
          label: "Pop top ('B')",
          line: 4,
          items: ["A"],
          activeIndexes: [0],
          variables: { size: 1, top: "A", popped: "B" },
          explanation: "Last-In First-Out removes 'B' first.",
          output: "popped: B",
        },
      ],
    },
  },
  hashing: {
    title: "Hash Table Buckets & Collision",
    visualization: {
      type: "hash-table",
      sourceCode: [
        "buckets = [empty, empty, empty, empty]",
        "put('cat', 12)  // hash('cat') % 4 = 1",
        "put('dog', 25)  // hash('dog') % 4 = 3",
        "put('act', 99)  // collision at bucket 1",
      ].join("\n"),
      frames: [
        {
          label: "Allocate 4 buckets",
          line: 1,
          items: ["empty", "empty", "empty", "empty"],
          activeIndexes: [],
          variables: { capacity: 4, count: 0 },
          explanation: "Keys map to bucket indices via hash(key) % capacity.",
          output: "",
        },
        {
          label: "Insert 'cat' at bucket 1",
          line: 2,
          items: ["empty", "cat: 12", "empty", "empty"],
          activeIndexes: [1],
          variables: { key: "cat", bucket: 1, count: 1 },
          explanation: "Direct O(1) placement into bucket 1.",
          output: "",
        },
        {
          label: "Insert 'dog' at bucket 3",
          line: 3,
          items: ["empty", "cat: 12", "empty", "dog: 25"],
          activeIndexes: [3],
          variables: { key: "dog", bucket: 3, count: 2 },
          explanation: "Direct placement into bucket 3.",
          output: "",
        },
        {
          label: "Chaining collision at bucket 1",
          line: 4,
          items: ["empty", "cat: 12 -> act: 99", "empty", "dog: 25"],
          activeIndexes: [1],
          variables: { key: "act", bucket: 1, collision: true, count: 3 },
          explanation: "Separate chaining appends 'act' to bucket 1.",
          output: "bucket[1] chained",
        },
      ],
    },
  },
  trees: {
    title: "Binary Search Tree Lookup",
    visualization: {
      type: "tree",
      sourceCode: [
        "root = 15 (left: 8, right: 24)",
        "target = 24",
        "if (target > node.val) goRight()",
        "found node 24",
      ].join("\n"),
      frames: [
        {
          label: "Start at root (15)",
          line: 1,
          nodes: [
            { id: "15", label: "15", parentId: null },
            { id: "8", label: "8", parentId: "15" },
            { id: "24", label: "24", parentId: "15" },
          ],
          activeIndexes: [0],
          variables: { current: 15, target: 24 },
          explanation: "Compare target 24 with root 15.",
          output: "",
        },
        {
          label: "Branch right since 24 > 15",
          line: 3,
          nodes: [
            { id: "15", label: "15", parentId: null },
            { id: "8", label: "8", parentId: "15" },
            { id: "24", label: "24", parentId: "15" },
          ],
          activeIndexes: [2],
          variables: { current: 24, target: 24, found: true },
          explanation: "Right subtree holds values greater than 15; match found.",
          output: "Found 24",
        },
      ],
    },
  },
  graphs: {
    title: "Graph BFS Traversal",
    visualization: {
      type: "graph",
      sourceCode: [
        "queue = ['A']; visited = {'A'}",
        "curr = queue.shift() // 'A'",
        "enqueue neighbors ['B', 'C']",
        "visit 'B', then 'C'",
      ].join("\n"),
      frames: [
        {
          label: "Visit start vertex A",
          line: 1,
          nodes: [
            { id: "A", label: "A" },
            { id: "B", label: "B" },
            { id: "C", label: "C" },
          ],
          edges: [
            { from: "A", to: "B" },
            { from: "A", to: "C" },
          ],
          activeIndexes: [0],
          variables: { queue: ["A"], visited: ["A"] },
          explanation: "BFS starts from A and marks it visited.",
          output: "A",
        },
        {
          label: "Explore neighbors B and C",
          line: 3,
          nodes: [
            { id: "A", label: "A" },
            { id: "B", label: "B" },
            { id: "C", label: "C" },
          ],
          edges: [
            { from: "A", to: "B" },
            { from: "A", to: "C" },
          ],
          activeIndexes: [1, 2],
          variables: { queue: ["B", "C"], visited: ["A", "B", "C"] },
          explanation: "Breadth-first search visits all depth-1 neighbors before depth-2.",
          output: "A -> B -> C",
        },
      ],
    },
  },
  "complexity-analysis": {
    title: "Asymptotic Growth Comparison",
    visualization: {
      type: "array",
      sourceCode: [
        "n = 16",
        "O(1): 1 step",
        "O(log n): 4 steps",
        "O(n): 16 steps",
        "O(n^2): 256 steps",
      ].join("\n"),
      frames: [
        {
          label: "Constant O(1) vs Logarithmic O(log n)",
          line: 2,
          items: ["O(1): 1", "O(log n): 4", "O(n): 16", "O(n^2): 256"],
          activeIndexes: [0, 1],
          variables: { n: 16, fastest: "O(1)" },
          explanation: "O(1) and O(log n) stay tiny even as n grows.",
          output: "",
        },
        {
          label: "Linear O(n) vs Quadratic O(n^2)",
          line: 5,
          items: ["O(1): 1", "O(log n): 4", "O(n): 16", "O(n^2): 256"],
          activeIndexes: [2, 3],
          variables: { n: 16, quadraticOps: 256 },
          explanation: "Nested loops scale quadratically (256 ops at n=16).",
          output: "",
        },
      ],
    },
  },
  "oop-basics": {
    title: "Class Blueprint & Object Instances",
    visualization: {
      type: "oop",
      sourceCode: [
        "class Student { constructor(name) { this.name = name; } }",
        "const s1 = new Student('Asha');",
        "const s2 = new Student('Rohan');",
      ].join("\n"),
      frames: [
        {
          label: "Define Student class",
          line: 1,
          nodes: [{ id: "cls", label: "class Student { name }" }],
          activeIndexes: [0],
          variables: { classes: 1, instances: 0 },
          explanation: "A class defines shared structure and methods.",
          output: "",
        },
        {
          label: "Instantiate s1 and s2",
          line: 3,
          nodes: [
            { id: "cls", label: "class Student" },
            { id: "s1", label: "s1: { name: 'Asha' }" },
            { id: "s2", label: "s2: { name: 'Rohan' }" },
          ],
          edges: [
            { from: "cls", to: "s1" },
            { from: "cls", to: "s2" },
          ],
          activeIndexes: [1, 2],
          variables: { classes: 1, instances: 2 },
          explanation: "Each instance holds its own state while sharing the Student blueprint.",
          output: "",
        },
      ],
    },
  },
  "error-handling": {
    title: "Try / Catch / Finally Control Flow",
    visualization: {
      type: "memory-flow",
      sourceCode: [
        "try {",
        "  throw new Error('Invalid input');",
        "} catch (err) {",
        "  status = 'recovered';",
        "} finally {",
        "  cleanup = true;",
        "}",
      ].join("\n"),
      frames: [
        {
          label: "Enter try block and throw",
          line: 2,
          items: ["try", "catch(err)", "finally"],
          activeIndexes: [0],
          variables: { status: "running", cleanup: false },
          explanation: "Throwing an error immediately transfers control to catch.",
          output: "",
        },
        {
          label: "Handle error in catch",
          line: 4,
          items: ["try", "catch(err)", "finally"],
          activeIndexes: [1],
          variables: { status: "recovered", cleanup: false },
          explanation: "The catch block handles the exception safely.",
          output: "Caught: Invalid input",
        },
        {
          label: "Always execute finally",
          line: 6,
          items: ["try", "catch(err)", "finally"],
          activeIndexes: [2],
          variables: { status: "recovered", cleanup: true },
          explanation: "The finally block runs whether an error occurred or not.",
          output: "Caught: Invalid input",
        },
      ],
    },
  },
  sql: {
    title: "SQL SELECT + WHERE Filtering",
    visualization: {
      type: "sql-table",
      sourceCode: [
        "SELECT name, score",
        "FROM students",
        "WHERE score >= 80;",
      ].join("\n"),
      frames: [
        {
          label: "Scan FROM students",
          line: 2,
          items: ["Asha | 92", "Dev | 68", "Meera | 85"],
          activeIndexes: [0, 1, 2],
          variables: { table: "students", rowsScanned: 3 },
          explanation: "SQL reads all candidate rows from the students table.",
          output: "",
        },
        {
          label: "Apply WHERE score >= 80",
          line: 3,
          items: ["Asha | 92", "Meera | 85"],
          activeIndexes: [0, 1],
          variables: { table: "students", matchedRows: 2 },
          explanation: "Rows failing the predicate (Dev | 68) are filtered out.",
          output: "2 rows returned",
        },
      ],
    },
  },
  "dbms-concepts": {
    title: "ACID Transaction Lifecycle",
    visualization: {
      type: "sql-table",
      sourceCode: [
        "BEGIN TRANSACTION;",
        "UPDATE accounts SET balance = balance - 100 WHERE id = 1;",
        "UPDATE accounts SET balance = balance + 100 WHERE id = 2;",
        "COMMIT;",
      ].join("\n"),
      frames: [
        {
          label: "Begin atomic transaction",
          line: 1,
          items: ["id=1 | balance=500", "id=2 | balance=300"],
          activeIndexes: [],
          variables: { state: "ACTIVE" },
          explanation: "Changes remain isolated until COMMIT.",
          output: "",
        },
        {
          label: "Debit & Credit + COMMIT",
          line: 4,
          items: ["id=1 | balance=400", "id=2 | balance=400"],
          activeIndexes: [0, 1],
          variables: { state: "COMMITTED" },
          explanation: "Both updates succeed together atomically and durably.",
          output: "COMMIT OK",
        },
      ],
    },
  },
  postgresql: {
    title: "PostgreSQL Indexed Query Plan",
    visualization: {
      type: "sql-table",
      sourceCode: [
        "CREATE INDEX idx_users_email ON users(email);",
        "SELECT id, email FROM users WHERE email = 'asha@example.com';",
      ].join("\n"),
      frames: [
        {
          label: "Index Scan on idx_users_email",
          line: 1,
          items: ["Index: asha@example.com -> row #14"],
          activeIndexes: [0],
          variables: { plan: "Index Scan", rowsExamined: 1 },
          explanation: "B-tree index jumps directly to the matching tuple.",
          output: "",
        },
        {
          label: "Return projected row",
          line: 2,
          items: ["id=14 | email=asha@example.com"],
          activeIndexes: [0],
          variables: { plan: "Index Scan", returned: 1 },
          explanation: "Avoids a full sequential table scan.",
          output: "1 row",
        },
      ],
    },
  },
  "operating-systems": {
    title: "Process Scheduling States",
    visualization: {
      type: "system-flow",
      sourceCode: [
        "process.create() -> READY",
        "scheduler.dispatch() -> RUNNING",
        "io.wait() -> BLOCKED",
        "process.exit() -> TERMINATED",
      ].join("\n"),
      frames: [
        {
          label: "Process enters READY queue",
          line: 1,
          items: ["NEW", "READY", "RUNNING", "TERMINATED"],
          activeIndexes: [1],
          variables: { state: "READY" },
          explanation: "Process is loaded in memory and waiting for CPU time.",
          output: "",
        },
        {
          label: "CPU dispatches process",
          line: 2,
          items: ["NEW", "READY", "RUNNING", "TERMINATED"],
          activeIndexes: [2],
          variables: { state: "RUNNING" },
          explanation: "Scheduler assigns a CPU core to the process.",
          output: "",
        },
        {
          label: "Process completes execution",
          line: 4,
          items: ["NEW", "READY", "RUNNING", "TERMINATED"],
          activeIndexes: [3],
          variables: { state: "TERMINATED" },
          explanation: "OS reclaims memory and process control block.",
          output: "exit code 0",
        },
      ],
    },
  },
  "computer-networks": {
    title: "HTTP / TCP Request-Response Flow",
    visualization: {
      type: "system-flow",
      sourceCode: [
        "1. DNS Lookup -> 93.184.216.34",
        "2. TCP 3-Way Handshake (SYN, SYN-ACK, ACK)",
        "3. HTTP GET /api/skills",
        "4. HTTP 200 OK JSON Response",
      ].join("\n"),
      frames: [
        {
          label: "DNS + TCP Handshake",
          line: 2,
          items: ["Client", "DNS", "TCP Handshake", "Server"],
          activeIndexes: [0, 1, 2],
          variables: { protocol: "TCP", status: "CONNECTED" },
          explanation: "Client resolves IP and establishes a reliable TCP connection.",
          output: "",
        },
        {
          label: "HTTP Request & 200 OK",
          line: 4,
          items: ["Client", "GET /api/skills", "Server", "200 OK"],
          activeIndexes: [1, 3],
          variables: { protocol: "HTTP/1.1", status: 200 },
          explanation: "Server processes the request and returns JSON payload.",
          output: "200 OK",
        },
      ],
    },
  },
  "rest-apis": {
    title: "REST API Request Pipeline",
    visualization: {
      type: "system-flow",
      sourceCode: [
        "POST /api/roadmap",
        "Validate JSON body (Zod)",
        "Compute deterministic roadmap",
        "Return 201 Created",
      ].join("\n"),
      frames: [
        {
          label: "Receive & Validate Request",
          line: 2,
          items: ["Client", "Route Handler", "Zod Validation", "Response"],
          activeIndexes: [1, 2],
          variables: { method: "POST", valid: true },
          explanation: "Server validates input schema before mutating state.",
          output: "",
        },
        {
          label: "Return 201 Created",
          line: 4,
          items: ["Client", "Route Handler", "Zod Validation", "201 Created"],
          activeIndexes: [3],
          variables: { method: "POST", status: 201 },
          explanation: "Structured JSON response is returned to the client.",
          output: "201 Created",
        },
      ],
    },
  },
  git: {
    title: "Git Working Tree, Staging & Commit",
    visualization: {
      type: "system-flow",
      sourceCode: [
        "edit index.js        # Working Tree",
        "git add index.js     # Staging Area",
        "git commit -m 'fix'  # Local Repo",
        "git push origin main # Remote Repo",
      ].join("\n"),
      frames: [
        {
          label: "Modify file in Working Tree",
          line: 1,
          items: ["Working Tree", "Staging Area", "Local Repo", "Remote"],
          activeIndexes: [0],
          variables: { branch: "main", staged: false },
          explanation: "Changes exist locally but are not staged yet.",
          output: "",
        },
        {
          label: "Stage with git add",
          line: 2,
          items: ["Working Tree", "Staging Area", "Local Repo", "Remote"],
          activeIndexes: [1],
          variables: { branch: "main", staged: true },
          explanation: "Snapshot is prepared in the index/staging area.",
          output: "",
        },
        {
          label: "Record snapshot with git commit",
          line: 3,
          items: ["Working Tree", "Staging Area", "Local Repo", "Remote"],
          activeIndexes: [2],
          variables: { branch: "main", commit: "a1b2c3d" },
          explanation: "Commit creates an immutable history node.",
          output: "[main a1b2c3d] fix",
        },
      ],
    },
  },
  "system-design": {
    title: "Scalable Web Architecture Flow",
    visualization: {
      type: "system-flow",
      sourceCode: [
        "Client -> CDN / Load Balancer",
        "Load Balancer -> App Servers",
        "App Server -> Cache Hit? Return",
        "Cache Miss -> Primary Database",
      ].join("\n"),
      frames: [
        {
          label: "Route through Load Balancer",
          line: 2,
          items: ["Client", "Load Balancer", "App Server", "Cache / DB"],
          activeIndexes: [0, 1, 2],
          variables: { cacheHit: false },
          explanation: "Load balancer distributes traffic across stateless app servers.",
          output: "",
        },
        {
          label: "Read from Cache or Database",
          line: 4,
          items: ["Client", "Load Balancer", "App Server", "Cache / DB"],
          activeIndexes: [3],
          variables: { cacheHit: true, latencyMs: 8 },
          explanation: "Caching hot reads reduces database load and latency.",
          output: "200 OK (8ms)",
        },
      ],
    },
  },
  html: {
    title: "HTML DOM Tree Structure",
    visualization: {
      type: "tree",
      sourceCode: [
        "<main>",
        "  <h1>SkillGraph</h1>",
        "  <p>Learn interactively</p>",
        "</main>",
      ].join("\n"),
      frames: [
        {
          label: "Parse <main> root and children",
          line: 1,
          nodes: [
            { id: "main", label: "main", parentId: null },
            { id: "h1", label: "h1", parentId: "main" },
            { id: "p", label: "p", parentId: "main" },
          ],
          activeIndexes: [0, 1, 2],
          variables: { root: "main", children: 2 },
          explanation: "Browser parses HTML tags into a hierarchical DOM tree.",
          output: "",
        },
      ],
    },
  },
  css: {
    title: "CSS Box Model Layers",
    visualization: {
      type: "system-flow",
      sourceCode: [
        ".card { padding: 16px; border: 1px solid; margin: 12px; }",
      ].join("\n"),
      frames: [
        {
          label: "Box Model: Content -> Padding -> Border -> Margin",
          line: 1,
          items: ["Content", "Padding (16px)", "Border (1px)", "Margin (12px)"],
          activeIndexes: [0, 1, 2, 3],
          variables: { boxSizing: "border-box" },
          explanation: "Every CSS element renders as four concentric box layers.",
          output: "",
        },
      ],
    },
  },
  react: {
    title: "React State Update & Re-render",
    visualization: {
      type: "system-flow",
      sourceCode: [
        "const [count, setCount] = useState(0);",
        "setCount(count + 1);",
        "// React reconciles virtual DOM -> updates DOM",
      ].join("\n"),
      frames: [
        {
          label: "Initial render (count = 0)",
          line: 1,
          items: ["State (0)", "Render JSX", "Virtual DOM", "Browser DOM"],
          activeIndexes: [0, 1],
          variables: { count: 0 },
          explanation: "Component renders UI deterministically from state.",
          output: "",
        },
        {
          label: "State update triggers re-render (count = 1)",
          line: 2,
          items: ["State (1)", "Render JSX", "Virtual DOM", "Browser DOM"],
          activeIndexes: [0, 2, 3],
          variables: { count: 1 },
          explanation: "Only changed DOM nodes are committed after reconciliation.",
          output: "",
        },
      ],
    },
  },
  nextjs: {
    title: "Next.js App Router Request Flow",
    visualization: {
      type: "system-flow",
      sourceCode: [
        "Request /learn",
        "Server Component / Route Handler",
        "Client Hydration (Interactive UI)",
      ].join("\n"),
      frames: [
        {
          label: "Server render + Client hydration",
          line: 2,
          items: ["Browser Request", "Next.js Server", "HTML + RSC Payload", "Hydrated UI"],
          activeIndexes: [1, 2],
          variables: { router: "App Router" },
          explanation: "Next.js renders on the server and hydrates interactive client components.",
          output: "",
        },
      ],
    },
  },
  nodejs: {
    title: "Node.js Event Loop Cycle",
    visualization: {
      type: "system-flow",
      sourceCode: [
        "fs.readFile('data.json', cb);",
        "// Call Stack continues",
        "// Event Loop invokes cb when I/O completes",
      ].join("\n"),
      frames: [
        {
          label: "Offload async I/O",
          line: 1,
          items: ["Call Stack", "libuv I/O", "Callback Queue", "Event Loop"],
          activeIndexes: [0, 1],
          variables: { blocked: false },
          explanation: "Non-blocking I/O lets the main thread keep handling work.",
          output: "",
        },
        {
          label: "Event Loop pushes callback",
          line: 3,
          items: ["Call Stack", "libuv I/O", "Callback Queue", "Event Loop"],
          activeIndexes: [2, 3],
          variables: { callbackReady: true },
          explanation: "When the call stack is empty, queued callbacks run.",
          output: "",
        },
      ],
    },
  },
  python: {
    title: "Python List Comprehension Stepper",
    visualization: {
      type: "array",
      sourceCode: [
        "nums = [1, 2, 3, 4]",
        "squares = [x * x for x in nums]",
      ].join("\n"),
      frames: [
        {
          label: "Input list nums",
          line: 1,
          items: [1, 2, 3, 4],
          activeIndexes: [],
          variables: { nums: "[1, 2, 3, 4]" },
          explanation: "Iterate over each element in nums.",
          output: "",
        },
        {
          label: "Compute squares",
          line: 2,
          items: [1, 4, 9, 16],
          activeIndexes: [0, 1, 2, 3],
          variables: { squares: "[1, 4, 9, 16]" },
          explanation: "Each element x is mapped to x * x.",
          output: "[1, 4, 9, 16]",
        },
      ],
    },
  },
  java: {
    title: "Java JVM Compile & Execute Flow",
    visualization: {
      type: "system-flow",
      sourceCode: [
        "javac Main.java  // -> Main.class bytecode",
        "java Main        // JVM executes bytecode",
      ].join("\n"),
      frames: [
        {
          label: "Compile to bytecode & run on JVM",
          line: 2,
          items: ["Main.java", "javac", "Main.class (Bytecode)", "JVM"],
          activeIndexes: [2, 3],
          variables: { platform: "JVM" },
          explanation: "Bytecode runs portably on any JVM.",
          output: "",
        },
      ],
    },
  },
  cpp: {
    title: "C++ Pointer & Value Memory View",
    visualization: {
      type: "memory-flow",
      sourceCode: [
        "int x = 42;",
        "int* ptr = &x;",
        "*ptr = 99;",
      ].join("\n"),
      frames: [
        {
          label: "Allocate x and pointer ptr",
          line: 2,
          items: ["x = 42 (0x100)", "ptr = 0x100"],
          activeIndexes: [0, 1],
          variables: { x: 42, ptr: "0x100" },
          explanation: "ptr stores the memory address of x.",
          output: "",
        },
        {
          label: "Dereference *ptr = 99",
          line: 3,
          items: ["x = 99 (0x100)", "ptr = 0x100"],
          activeIndexes: [0],
          variables: { x: 99, ptr: "0x100" },
          explanation: "Writing through *ptr mutates x at address 0x100.",
          output: "",
        },
      ],
    },
  },
};

const UNSUPPORTED_CONCEPTS = {
  typescript: {
    title: "TypeScript",
    reason: "Static type-checking happens at compile time rather than runtime step animation.",
  },
  "responsive-design": {
    title: "Responsive Design",
    reason: "Viewport breakpoint layouts are best explored visually in the browser rather than step-by-step execution.",
  },
  tailwind: {
    title: "Tailwind CSS",
    reason: "Utility CSS class composition does not have a meaningful step-by-step execution trace.",
  },
  mongodb: {
    title: "MongoDB",
    reason: "Document database cluster queries are not yet modeled with a deterministic step visualizer.",
  },
  "numpy-pandas": {
    title: "NumPy & Pandas",
    reason: "Vectorized Python DataFrame operations require a Python runtime not executed in the browser.",
  },
  "ml-basics": {
    title: "Machine Learning Basics",
    reason: "Gradient descent and model training visualizations are not yet implemented deterministically.",
  },
  "data-visualization": {
    title: "Data Visualization",
    reason: "Charting libraries are not yet modeled as step-by-step execution frames.",
  },
  "llm-apis": {
    title: "LLM APIs",
    reason: "External LLM streaming calls cannot be deterministically stepped offline.",
  },
  "linux-basics": {
    title: "Linux Basics",
    reason: "Shell process and filesystem commands are not executed in a sandboxed Linux kernel here.",
  },
  testing: {
    title: "Software Testing",
    reason: "Test runner assertions are best explored in Code Lab & Trace or Vitest.",
  },
};

export const CONCEPT_COVERAGE = [
  ...Object.entries(JS_TRACE_CONCEPTS).map(([id, cfg]) => ({
    id,
    title: cfg.title,
    supported: true,
    visualType: cfg.type,
    executionMode: "controlled-interpreter",
  })),
  ...Object.entries(DETERMINISTIC_CONCEPTS).map(([id, cfg]) => ({
    id,
    title: cfg.title,
    supported: true,
    visualType: cfg.visualization.type,
    executionMode: "deterministic-demo",
  })),
  ...Object.entries(UNSUPPORTED_CONCEPTS).map(([id, cfg]) => ({
    id,
    title: cfg.title,
    supported: false,
    visualType: null,
    executionMode: "unsupported",
    reason: cfg.reason,
  })),
];

export function resolveConceptId(topicOrId = "") {
  const slug = slugifyTopic(topicOrId);
  if (JS_TRACE_CONCEPTS[slug] || DETERMINISTIC_CONCEPTS[slug] || UNSUPPORTED_CONCEPTS[slug]) {
    return slug;
  }
  if (ALIAS_MAP[slug]) {
    return ALIAS_MAP[slug];
  }
  for (const [alias, target] of Object.entries(ALIAS_MAP)) {
    if (slug.includes(alias)) return target;
  }
  for (const key of [
    ...Object.keys(JS_TRACE_CONCEPTS),
    ...Object.keys(DETERMINISTIC_CONCEPTS),
    ...Object.keys(UNSUPPORTED_CONCEPTS),
  ]) {
    if (slug.includes(key)) return key;
  }
  return slug;
}

export function getConceptVisualisation(topicOrId = "") {
  const conceptId = resolveConceptId(topicOrId);

  if (JS_TRACE_CONCEPTS[conceptId]) {
    const cfg = JS_TRACE_CONCEPTS[conceptId];
    return {
      supported: true,
      conceptId,
      title: cfg.title,
      traceKind: "controlled-interpreter",
      visualization: buildTraceFrames(cfg.sourceCode, cfg.type, cfg.transform),
    };
  }

  if (DETERMINISTIC_CONCEPTS[conceptId]) {
    const cfg = DETERMINISTIC_CONCEPTS[conceptId];
    return {
      supported: true,
      conceptId,
      title: cfg.title,
      traceKind: "deterministic-demo",
      visualization: cfg.visualization,
    };
  }

  if (UNSUPPORTED_CONCEPTS[conceptId]) {
    const cfg = UNSUPPORTED_CONCEPTS[conceptId];
    return {
      supported: false,
      conceptId,
      title: cfg.title,
      reason: cfg.reason,
      visualization: null,
    };
  }

  return {
    supported: false,
    conceptId: conceptId || "unknown",
    title: topicOrId || "Unknown concept",
    reason:
      "No verified deterministic visualization is registered for this topic yet. Use Code Lab & Trace or Ask AI to explore it.",
    visualization: null,
  };
}
