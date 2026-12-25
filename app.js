// localStorage에 저장할 때 사용할 이름(키)
const STORAGE_KEY = "student_todo_items";

// 할 일 목록을 담는 유일한 데이터 배열
let todos = loadTodos();

// 현재 선택된 필터 상태 ("all", "active", "completed")
let currentFilter = "all";

// 자주 사용할 HTML 요소들을 미리 찾아 변수에 저장
const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const errorMessage = document.getElementById("error-message");
const todoList = document.getElementById("todo-list");
const remainingCount = document.getElementById("remaining-count");
const progressText = document.getElementById("progress-text");
const progressPercent = document.getElementById("progress-percent");
const progressBar = document.getElementById("progress-bar");
const progressFill = document.getElementById("progress-fill");
const emptyMessage = document.getElementById("empty-message");
const filterButtons = document.querySelectorAll(".filter-btn");

// 할 일 객체가 올바른 구조인지 확인하는 함수
function isValidTodo(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    (typeof item.id === "string" || typeof item.id === "number") &&
    typeof item.text === "string" &&
    typeof item.completed === "boolean"
  );
}

// 소수점 없는 고유한 문자열 ID를 만드는 함수
function createTodoId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

// localStorage에서 저장된 할 일 배열을 불러오는 함수
function loadTodos() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return [];
    }
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed.filter(isValidTodo) : [];
  } catch (error) {
    return [];
  }
}

// 현재 todos 배열을 localStorage에 문자열(JSON)로 저장하는 함수
function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch (error) {
    // 저장소 차단이나 용량 초과 시에도 화면 갱신(render)이 멈추지 않도록 합니다.
  }
}

// 입력창 아래 안내 문구를 표시하거나 숨기는 함수
function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function clearError() {
  errorMessage.textContent = "";
  errorMessage.hidden = true;
}

// 새 할 일을 todos 배열에 추가하는 함수 (추가 성공 시 true 반환)
function addTodo(text) {
  const trimmedText = text.trim();
  if (!trimmedText) {
    clearError();
    return false;
  }

  // 전체 목록(진행중 + 완료)에 같은 내용이 있는지 확인
  const isDuplicate = todos.some((todo) => todo.text === trimmedText);
  if (isDuplicate) {
    showError("이미 등록된 할 일입니다.");
    return false;
  }

  const newTodo = {
    id: createTodoId(),
    text: trimmedText,
    completed: false,
  };

  todos.push(newTodo);

  // "완료" 탭에서 새 할 일을 추가한 경우 바로 보이도록 "전체" 탭으로 전환합니다.
  if (currentFilter === "completed") {
    currentFilter = "all";
  }

  clearError();
  saveTodos();
  render();
  return true;
}

// 특정 할 일의 완료 상태를 반전(true <-> false)하는 함수
function toggleTodo(id) {
  todos = todos.map((todo) =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo
  );
  saveTodos();
  render();
}

// 특정 할 일을 todos 배열에서 제거하는 함수
function deleteTodo(id) {
  todos = todos.filter((todo) => todo.id !== id);
  saveTodos();
  render();
}

// 현재 필터에 맞는 할 일 목록을 걸러서 돌려주는 함수
function getFilteredTodos() {
  if (currentFilter === "active") {
    return todos.filter((todo) => !todo.completed);
  }
  if (currentFilter === "completed") {
    return todos.filter((todo) => todo.completed);
  }
  return todos;
}

// todos 배열과 currentFilter를 기준으로 화면 전체를 다시 그리는 함수
function render() {
  // 기존 목록을 비운 뒤 처음부터 다시 그립니다.
  todoList.innerHTML = "";

  const filteredTodos = getFilteredTodos();

  // 완료되지 않은 할 일 개수 계산
  const totalCount = todos.length;
  const completedCount = todos.filter((todo) => todo.completed).length;
  const activeCount = totalCount - completedCount;
  remainingCount.textContent = `남은 할 일 ${activeCount}개`;

  // 진행률 계산: 완료 개수 ÷ 전체 개수 × 100 (전체가 0이면 0%)
  const progress =
    totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  progressText.textContent = `오늘 완료한 개수 ${completedCount} / ${totalCount}`;
  progressPercent.textContent = `${progress}%`;
  progressFill.style.width = `${progress}%`;
  progressBar.setAttribute("aria-valuenow", String(progress));

  // 필터 탭 버튼의 활성(active) 표시 갱신
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === currentFilter;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-selected", String(isActive));
  });

  // 보여줄 항목이 없으면 안내 문구를 표시합니다.
  emptyMessage.hidden = filteredTodos.length > 0;

  // 각 할 일 항목을 <li> 요소로 만들어 목록에 추가
  filteredTodos.forEach((todo) => {
    const listItem = document.createElement("li");
    listItem.className = "todo-item";
    if (todo.completed) {
      listItem.classList.add("completed");
    }

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-checkbox";
    checkbox.checked = todo.completed;
    checkbox.id = `todo-${todo.id}`;
    checkbox.addEventListener("change", () => toggleTodo(todo.id));

    const label = document.createElement("label");
    label.className = "todo-text";
    label.htmlFor = checkbox.id;
    label.textContent = todo.text;

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "삭제";
    deleteButton.addEventListener("click", () => deleteTodo(todo.id));

    listItem.append(checkbox, label, deleteButton);
    todoList.appendChild(listItem);
  });
}

// 폼 제출(Enter 키 또는 "추가" 버튼 클릭) 이벤트 연결
todoForm.addEventListener("submit", (event) => {
  event.preventDefault(); // 페이지가 새로고침되는 기본 동작을 막습니다.
  const isAdded = addTodo(todoInput.value);
  if (isAdded) {
    todoInput.value = "";
  }
  todoInput.focus();
});

// 사용자가 다시 입력을 시작하면 중복 안내 문구를 숨깁니다.
todoInput.addEventListener("input", () => {
  if (!errorMessage.hidden) {
    clearError();
  }
});

// 필터 탭 클릭 이벤트 연결
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    render();
  });
});

// 앱이 처음 열릴 때 화면을 한 번 그립니다.
render();
