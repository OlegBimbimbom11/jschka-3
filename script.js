//Исходный массив товаров (каталог). Корзина его не меняет
let goods = [];

//Корзина — отдельный массив. Позиция: { productId, quantity }
const cart = [];

//Текущее состояние каталога (применённые фильтры)
let currentCategory = "Все товары";
let priceOrder = ""; //"" — без сортировки, "asc" или "desc"
let searchText = ""; //применённый поисковый запрос
let minPrice = null; //null — нижней границы нет
let maxPrice = null; //null — верхней границы нет

//id выбранного товара (null — товар не выбран)
let selectedId = null;

// Элементы страницы
const productList = document.querySelector("#catalog");
const totalLabel = document.querySelector("#counter");
const filterMessage = document.querySelector("#filter-message");

const btnAll = document.querySelector("#btn-all");
const btnElectronics = document.querySelector("#btn-electronics");
const btnClothes = document.querySelector("#btn-clothes");
const btnHome = document.querySelector("#btn-home");
const btnCheapFirst = document.querySelector("#btn-asc");
const btnExpensiveFirst = document.querySelector("#btn-desc");

const searchInput = document.querySelector("#search-input");
const minInput = document.querySelector("#min-price");
const maxInput = document.querySelector("#max-price");
const btnApply = document.querySelector("#btn-apply");
const btnReset = document.querySelector("#btn-reset");

const detailsIdInput = document.querySelector("#details-id");
const btnDetails = document.querySelector("#btn-details");
const detailsInfo = document.querySelector("#details-info");
const btnAdd = document.querySelector("#btn-add");
const detailsMessage = document.querySelector("#details-message");

const cartList = document.querySelector("#cart-list");
const cartSummary = document.querySelector("#cart-summary");
const cartIdInput = document.querySelector("#cart-id");
const btnMinus = document.querySelector("#btn-minus");
const btnPlus = document.querySelector("#btn-plus");
const btnRemove = document.querySelector("#btn-remove");
const btnClear = document.querySelector("#btn-clear");
const cartMessage = document.querySelector("#cart-message");

//Загрузка товаров из products.json. Возвращает true при успехе, false при ошибке
async function loadProducts() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      throw new Error(`Ошибка HTTP: ${response.status}`);
    }
    const data = await response.json();

    if (!Array.isArray(data.goods)) {
      throw new Error("В products.json нет массива goods");
    }
    goods = data.goods;
    return true;
  } catch (error) {
    console.error("Ошибка при загрузке JSON:", error);
    productList.textContent = "Не удалось загрузить каталог товаров.";
    return false;
  }
}

//Вспомогательные функции

//Цена формата "85 000 ₽"
function formatPrice(price) {
  return price.toLocaleString("ru-RU") + " ₽";
}

//Показывает сообщение: isError = true - красным, false - зелёным
function setMessage(element, text, isError) {
  element.textContent = text;
  element.classList.toggle("error", isError && text !== "");
  element.classList.toggle("ok", !isError && text !== "");
}

//Ищет товар каталога по id, возвращает объект или null
function findGood(id) {
  for (let i = 0; i < goods.length; i++) {
    if (goods[i].id === id) {
      return goods[i];
    }
  }
  return null;
}

//Ищет позицию корзины по id товара, возвращает индекс или -1
function findCartIndex(id) {
  for (let i = 0; i < cart.length; i++) {
    if (cart[i].productId === id) {
      return i;
    }
  }
  return -1;
}

//Читает id из поля: целое число, если ввод неверный то null
function readId(text) {
  const clean = text.trim();
  if (clean === "") {
    return null;
  }
  const number = Number(clean);
  if (!Number.isInteger(number)) {
    return null;
  }
  return number;
}

//Читает цену из поля: null - поле пустое, NaN - неверный ввод, иначе число
function readPrice(text) {
  const clean = text.replace(/\s/g, "").replace(",", ".");
  if (clean === "") {
    return null; // пустая граница, значит нет ограничения
  }
  const number = Number(clean);
  if (!Number.isFinite(number) || number < 0) {
    return NaN;
  }
  return number;
}

//Каталог: отбор, сортировка, вывод

//1. Отбор: категория + поиск + цена одновременно. Возвращает новый массив
function getFilteredGoods() {
  const matched = [];

  for (let i = 0; i < goods.length; i++) {
    const item = goods[i];

    const categoryOk = currentCategory === "Все товары" || item.category === currentCategory;
    const searchOk = item.name.toLowerCase().includes(searchText); //пустая строка подходит всем
    const minOk = minPrice === null || item.price >= minPrice;
    const maxOk = maxPrice === null || item.price <= maxPrice;

    if (categoryOk && searchOk && minOk && maxOk) {
      matched.push(item);
    }
  }

  return matched;
}

//2. Сортировка: меняет только отобранный список, исходный массив не трогает
function sortByPrice(items) {
  if (priceOrder === "asc") {
    items.sort(function (a, b) {
      return a.price - b.price;
    });
  } else if (priceOrder === "desc") {
    items.sort(function (a, b) {
      return b.price - a.price;
    });
  }

  return items;
}

//3. DOM: выводит список и количество найденных товаров
function renderList(items) {
  let text = "";

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    text += "ID " + item.id + " | " + item.name + " | " + item.category + " | " + formatPrice(item.price) + "\n";
  }

  if (items.length === 0) {
    text = "Товары не найдены";
  }

  productList.textContent = text; //старый текст заменяется целиком
  totalLabel.textContent = "Найдено: " + items.length;
}

//Общий порядок обновления: отбор > сортировка > DOM
function refreshCatalog() {
  const visible = getFilteredGoods();
  const ordered = sortByPrice(visible);
  renderList(ordered);
}

//Подсветка нажатых кнопок
function markActiveButtons() {
  btnAll.classList.toggle("active", currentCategory === "Все товары");
  btnElectronics.classList.toggle("active", currentCategory === "Электроника");
  btnClothes.classList.toggle("active", currentCategory === "Одежда");
  btnHome.classList.toggle("active", currentCategory === "Дом");
  btnCheapFirst.classList.toggle("active", priceOrder === "asc");
  btnExpensiveFirst.classList.toggle("active", priceOrder === "desc");
}

function setCategory(category) {
  currentCategory = category;
  markActiveButtons();
  refreshCatalog();
}

function setPriceOrder(direction) {
  priceOrder = direction;
  markActiveButtons();
  refreshCatalog();
}

//Поиск и фильтр по цене

//Кнопка Применить проверяет поля и после меняет состояние
function applyFilters() {
  const newMin = readPrice(minInput.value);
  const newMax = readPrice(maxInput.value);

  if (Number.isNaN(newMin) || Number.isNaN(newMax)) {
    setMessage(filterMessage, "Цена должна быть неотрицательным числом. Фильтр не применён.", true);
    return;
  }

  if (newMin !== null && newMax !== null && newMin > newMax) {
    setMessage(filterMessage, "Минимальная цена больше максимальной. Фильтр не применён.", true);
    return;
  }

  searchText = searchInput.value.trim().toLowerCase();
  minPrice = newMin;
  maxPrice = newMax;
  setMessage(filterMessage, "", false);
  refreshCatalog();
}

//Кнопка Сбросить фильтры корзина и выбранный товар не меняются
function resetFilters() {
  searchInput.value = "";
  minInput.value = "";
  maxInput.value = "";
  searchText = "";
  minPrice = null;
  maxPrice = null;
  currentCategory = "Все товары";
  priceOrder = "";
  setMessage(filterMessage, "", false);
  markActiveButtons();
  refreshCatalog();
}

//Информация о товаре

function showDetails() {
  const id = readId(detailsIdInput.value);
  const good = id === null ? null : findGood(id);

  if (good === null) {
    selectedId = null; //неверный id сбрасывает выбор
    detailsInfo.textContent = "Товар не выбран";
    setMessage(detailsMessage, "Товар с таким ID не найден. Введите существующий ID.", true);
    return;
  }

  selectedId = good.id;
  detailsInfo.textContent = "ID " + good.id + " | " + good.name + " | " + good.category + " | " + formatPrice(good.price);
  setMessage(detailsMessage, "", false);
}

//Корзина

//Пересчитывает список и итоги по массиву cart
function refreshCart() {
  let text = "";
  let units = 0;
  let total = 0;

  for (let i = 0; i < cart.length; i++) {
    const position = cart[i];
    const good = findGood(position.productId); //название и цену берём из каталога
    const cost = good.price * position.quantity;

    text += "ID " + good.id + " | " + good.name + " | " + formatPrice(good.price) +
      " × " + position.quantity + " = " + formatPrice(cost) + "\n";
    units += position.quantity;
    total += cost;
  }

  if (cart.length === 0) {
    text = "Корзина пуста";
  }

  cartList.textContent = text;
  cartSummary.textContent = "Позиций: " + cart.length + " | Единиц: " + units + " | ИТОГО: " + formatPrice(total);
  refreshCheckoutIfOpen(); //если открыта форма заказа, обновляем и её
}

function addToCart() {
  const good = selectedId === null ? null : findGood(selectedId);

  if (good === null) {
    setMessage(detailsMessage, "Сначала выберите товар кнопкой «Подробнее».", true);
    return;
  }

  const index = findCartIndex(good.id);
  if (index === -1) {
    cart.push({ productId: good.id, quantity: 1 }); //новая позиция
  } else {
    cart[index].quantity++; //повторный товар только +1, строка не дублируется
  }

  cartIdInput.value = good.id;
  setMessage(detailsMessage, "«" + good.name + "» добавлен в корзину.", false);
  setMessage(cartMessage, "", false);
  persistCart();
  refreshCart();
}

//Находит позицию корзины по id из поля, при ошибке показывает сообщение и возвращает -1
function findPositionFromInput() {
  const id = readId(cartIdInput.value);

  if (id === null) {
    setMessage(cartMessage, "Введите ID позиции корзины (целое число).", true);
    return -1;
  }

  const index = findCartIndex(id);
  if (index === -1) {
    setMessage(cartMessage, "В корзине нет товара с ID " + id + ".", true);
  }
  return index;
}

function increaseQuantity() {
  const index = findPositionFromInput();
  if (index === -1) {
    return;
  }

  cart[index].quantity++;
  setMessage(cartMessage, "", false);
  persistCart();
  refreshCart();
}

function decreaseQuantity() {
  const index = findPositionFromInput();
  if (index === -1) {
    return;
  }

  if (cart[index].quantity === 1) {
    cart.splice(index, 1); //при количестве 1 позиция удаляется
  } else {
    cart[index].quantity--;
  }

  setMessage(cartMessage, "", false);
  persistCart();
  refreshCart();
}

function removePosition() {
  const index = findPositionFromInput();
  if (index === -1) {
    return;
  }

  cart.splice(index, 1);
  setMessage(cartMessage, "", false);
  persistCart();
  refreshCart();
}

function clearCart() {
  cart.length = 0; //каталог и фильтры не затрагиваются
  setMessage(cartMessage, "", false);
  persistCart();
  refreshCart();
}

//Обработчики кликов

btnAll.addEventListener("click", function () {
  setCategory("Все товары");
});

btnElectronics.addEventListener("click", function () {
  setCategory("Электроника");
});

btnClothes.addEventListener("click", function () {
  setCategory("Одежда");
});

btnHome.addEventListener("click", function () {
  setCategory("Дом");
});

btnCheapFirst.addEventListener("click", function () {
  setPriceOrder("asc");
});

btnExpensiveFirst.addEventListener("click", function () {
  setPriceOrder("desc");
});

btnApply.addEventListener("click", applyFilters);
btnReset.addEventListener("click", resetFilters);
btnDetails.addEventListener("click", showDetails);
btnAdd.addEventListener("click", addToCart);
btnPlus.addEventListener("click", increaseQuantity);
btnMinus.addEventListener("click", decreaseQuantity);
btnRemove.addEventListener("click", removePosition);
btnClear.addEventListener("click", clearCart);

//v3.0: разделы, профиль, заказы, localStorage

//Ключи localStorage
const KEY_PROFILE = "os_profile";
const KEY_CART = "os_cart";
const KEY_ORDERS = "os_orders";

const PAYMENT_METHODS = ["Debit", "Credit"];
const ORDER_STATUS = "DEMO_CREATED";

//Состояние v3.0
let profile = null; //{ name, email } или null, если профиля нет
let isLoggedIn = false; //временное состояние входа, в localStorage НЕ сохраняется
let orders = []; //массив заказов
let ordersBroken = false; //true, если сохранённые заказы повреждены: их нельзя перезаписывать
let catalogLoaded = false; //true, если products.json загружен

//Элементы страницы
const sectionCatalog = document.querySelector("#section-catalog");
const sectionCart = document.querySelector("#section-cart");
const sectionAccount = document.querySelector("#section-account");
const sectionHistory = document.querySelector("#section-history");

const navCatalog = document.querySelector("#nav-catalog");
const navCart = document.querySelector("#nav-cart");
const navAccount = document.querySelector("#nav-account");
const navHistory = document.querySelector("#nav-history");

const guestBox = document.querySelector("#guest-box");
const userBox = document.querySelector("#user-box");
const registerForm = document.querySelector("#register-form");
const regNameInput = document.querySelector("#reg-name");
const regEmailInput = document.querySelector("#reg-email");
const registerMessage = document.querySelector("#register-message");
const loginForm = document.querySelector("#login-form");
const loginEmailInput = document.querySelector("#login-email");
const loginMessage = document.querySelector("#login-message");
const userInfo = document.querySelector("#user-info");
const userOrdersCount = document.querySelector("#user-orders-count");
const btnLogout = document.querySelector("#btn-logout");

const btnCheckout = document.querySelector("#btn-checkout");
const btnGoLogin = document.querySelector("#btn-go-login");
const checkoutMessage = document.querySelector("#checkout-message");
const checkoutForm = document.querySelector("#checkout-form");
const checkoutItems = document.querySelector("#checkout-items");
const checkoutTotal = document.querySelector("#checkout-total");
const recipientInput = document.querySelector("#recipient-name");
const addressInput = document.querySelector("#delivery-address");
const btnBack = document.querySelector("#btn-back");

const historyList = document.querySelector("#history-list");
const storageMessage = document.querySelector("#storage-message");

//Хранение: localStorage + JSON

//Записывает данные в localStorage как JSON-строку. true - успех, false - ошибка
function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

//Читает данные. Возвращает { status: "empty" | "ok" | "broken", value }
function readFromStorage(key) {
  let text;
  try {
    text = localStorage.getItem(key);
  } catch (error) {
    return { status: "broken", value: null };
  }

  if (text === null) {
    return { status: "empty", value: null }; //записи ещё нет
  }

  try {
    return { status: "ok", value: JSON.parse(text) };
  } catch (error) {
    return { status: "broken", value: null }; //испорченный JSON
  }
}

//Проверки данных

function isValidProfile(value) {
  return value !== null && typeof value === "object" &&
    typeof value.name === "string" && typeof value.email === "string";
}

//Позиция корзины: ID есть в каталоге, количество — целое положительное число
function isValidCartPosition(position) {
  return position !== null && typeof position === "object" &&
    Number.isInteger(position.productId) && findGood(position.productId) !== null &&
    Number.isInteger(position.quantity) && position.quantity > 0;
}

function isValidOrder(value) {
  return value !== null && typeof value === "object" &&
    Number.isInteger(value.id) && typeof value.userEmail === "string" &&
    Array.isArray(value.items) && typeof value.total === "number";
}

//Все ли позиции корзины корректны?
function isCartValid() {
  for (let i = 0; i < cart.length; i++) {
    if (!isValidCartPosition(cart[i])) {
      return false;
    }
  }
  return true;
}

//Заново считает итог корзины по исходным ценам каталога
function calculateCartTotal() {
  let total = 0;
  for (let i = 0; i < cart.length; i++) {
    const good = findGood(cart[i].productId);
    total += good.price * cart[i].quantity;
  }
  return total;
}

//Следующий id заказа больше всех сохранённых
function getNextOrderId() {
  let maxId = 0;
  for (let i = 0; i < orders.length; i++) {
    if (orders[i].id > maxId) {
      maxId = orders[i].id;
    }
  }
  return maxId + 1;
}

//Заказы текущего профиля, новые сверху
function getUserOrders() {
  const result = [];
  for (let i = 0; i < orders.length; i++) {
    if (profile !== null && orders[i].userEmail === profile.email) {
      result.push(orders[i]);
    }
  }
  result.sort(function (a, b) {
    return b.id - a.id;
  });
  return result;
}

//Загрузка сохранённых данных при запуске

function loadSavedData() {
  const problems = [];

  //Профиль
  const savedProfile = readFromStorage(KEY_PROFILE);
  if (savedProfile.status === "ok" && isValidProfile(savedProfile.value)) {
    profile = savedProfile.value;
  } else if (savedProfile.status !== "empty") {
    problems.push("профиль");
  }

  //Корзина: восстанавливаем только после загрузки каталога (нужна проверка ID); неверные позиции пропускаем
  const savedCart = readFromStorage(KEY_CART);
  if (!catalogLoaded) {
    //каталог не загрузился: корзину не трогаем, чтобы не затереть сохранённое
  } else if (savedCart.status === "ok" && Array.isArray(savedCart.value)) {
    for (let i = 0; i < savedCart.value.length; i++) {
      if (isValidCartPosition(savedCart.value[i])) {
        cart.push({ productId: savedCart.value[i].productId, quantity: savedCart.value[i].quantity });
      } else {
        problems.push("позиция корзины");
      }
    }
  } else if (savedCart.status !== "empty") {
    problems.push("корзина");
  }

  //Заказы: при любой проблеме запрещаем перезапись, чтобы не уничтожить сохранённое
  const savedOrders = readFromStorage(KEY_ORDERS);
  if (savedOrders.status === "ok" && Array.isArray(savedOrders.value)) {
    for (let i = 0; i < savedOrders.value.length; i++) {
      if (isValidOrder(savedOrders.value[i])) {
        orders.push(savedOrders.value[i]);
      } else {
        ordersBroken = true;
      }
    }
  } else if (savedOrders.status !== "empty") {
    ordersBroken = true;
  }
  if (ordersBroken) {
    problems.push("история заказов");
  }

  if (problems.length > 0) {
    setMessage(storageMessage, "Часть сохранённых данных повреждена (" + problems.join(", ") +
      "). Сохранённые заказы не изменены; новые заказы временно отключены.", true);
  }
}

//Сохраняет корзину после операции; при ошибке показывает сообщение
function persistCart() {
  if (!catalogLoaded) {
    return; //без каталога корзину не сохраняем
  }
  if (!saveToStorage(KEY_CART, cart)) {
    setMessage(cartMessage, "Не удалось сохранить корзину в браузере.", true);
  }
}

//Разделы страницы

const sections = { catalog: sectionCatalog, cart: sectionCart, account: sectionAccount, history: sectionHistory };
const navButtons = { catalog: navCatalog, cart: navCart, account: navAccount, history: navHistory };

//Показывает один раздел, остальные скрывает. Корзина и данные при этом не трогаются
function showSection(name) {
  if (name === "history" && !isLoggedIn) {
    name = "account"; //история доступна только после входа
  }

  for (const key in sections) {
    sections[key].hidden = key !== name;
    navButtons[key].classList.toggle("active", key === name);
  }
}

//Личный кабинет

function refreshAccount() {
  guestBox.hidden = isLoggedIn;
  userBox.hidden = !isLoggedIn;
  navHistory.hidden = !isLoggedIn;

  if (isLoggedIn) {
    const count = getUserOrders().length; //счётчик считается по массиву orders
    userInfo.textContent = "Имя: " + profile.name + "\nEmail: " + profile.email;
    userOrdersCount.textContent = count === 0 ? "У вас пока нет заказов" : "Оформлено заказов: " + count;
  }

  renderHistory();
}

function handleRegister(event) {
  event.preventDefault(); //страница не перезагружается

  if (profile !== null) {
    setMessage(registerMessage, "Профиль уже создан. Профиль не перезаписан: выполните вход.", true);
    return;
  }

  const name = regNameInput.value.trim();
  const email = regEmailInput.value.trim().toLowerCase();

  if (name.length < 2) {
    setMessage(registerMessage, "Имя должно содержать не менее 2 символов.", true);
    return;
  }

  if (email === "" || !regEmailInput.checkValidity()) {
    setMessage(registerMessage, "Введите email в правильном формате, например student@example.com.", true);
    return;
  }

  const newProfile = { name: name, email: email };
  if (!saveToStorage(KEY_PROFILE, newProfile)) {
    setMessage(registerMessage, "Не удалось сохранить профиль в браузере.", true);
    return;
  }

  profile = newProfile;
  isLoggedIn = true; //после регистрации сразу открываем кабинет
  regNameInput.value = "";
  regEmailInput.value = "";
  setMessage(registerMessage, "", false);
  refreshAccount();
  showSection("account");
}

function handleLogin(event) {
  event.preventDefault();

  const email = loginEmailInput.value.trim().toLowerCase();

  if (profile === null || email === "" || email !== profile.email) {
    setMessage(loginMessage, "Профиль не найден", true);
    return;
  }

  isLoggedIn = true;
  loginEmailInput.value = "";
  setMessage(loginMessage, "", false);
  setMessage(registerMessage, "", false);
  refreshAccount();
  showSection("account");
}

function logout() {
  isLoggedIn = false;
  closeCheckout();
  setMessage(checkoutMessage, "", false);
  btnGoLogin.hidden = true;
  refreshAccount(); //скрывает кабинет и историю
  showSection("account");
}

//Оформление заказа

function setCheckoutMessage(text, isError, showLoginButton) {
  setMessage(checkoutMessage, text, isError);
  btnGoLogin.hidden = !showLoginButton;
}

//Список позиций и предварительный итог в форме
function refreshCheckoutSummary() {
  let text = "";
  for (let i = 0; i < cart.length; i++) {
    const good = findGood(cart[i].productId);
    text += good.name + " × " + cart[i].quantity + " по " + formatPrice(good.price) +
      " = " + formatPrice(good.price * cart[i].quantity) + "\n";
  }
  checkoutItems.textContent = text;
  checkoutTotal.textContent = "Предварительный итог: " + formatPrice(calculateCartTotal());
}

//Если форма открыта, а корзину изменили, то обновляем состав. пустая корзина закрывает форму
function refreshCheckoutIfOpen() {
  if (checkoutForm.hidden) {
    return;
  }
  if (cart.length === 0) {
    closeCheckout();
  } else {
    refreshCheckoutSummary();
  }
}

function closeCheckout() {
  checkoutForm.hidden = true;
}

function openCheckout() {
  setCheckoutMessage("", false, false);

  if (cart.length === 0) {
    closeCheckout();
    setCheckoutMessage("Добавьте товары в корзину", true, false);
    return;
  }

  if (!isLoggedIn) {
    closeCheckout();
    setCheckoutMessage("Для оформления заказа выполните учебный вход.", true, true);
    return;
  }

  if (ordersBroken) {
    closeCheckout();
    setCheckoutMessage("История заказов повреждена: оформление отключено, чтобы не потерять данные.", true, false);
    return;
  }

  if (recipientInput.value.trim() === "") {
    recipientInput.value = profile.name; //имя берём из профиля
  }
  refreshCheckoutSummary();
  checkoutForm.hidden = false;
}

//Выбранный способ оплаты или null
function getSelectedPayment() {
  const checked = document.querySelector('input[name="payment"]:checked');
  return checked === null ? null : checked.value;
}

function clearCheckoutFields() {
  recipientInput.value = "";
  addressInput.value = "";
  const checked = document.querySelector('input[name="payment"]:checked');
  if (checked !== null) {
    checked.checked = false;
  }
}

function handleCheckoutSubmit(event) {
  event.preventDefault(); //страница не перезагружается ни при ошибке, ни при успехе

  //Состояние входа, заказов и корзины
  if (!isLoggedIn) {
    setCheckoutMessage("Для оформления заказа выполните учебный вход.", true, true);
    return;
  }
  if (ordersBroken) {
    setCheckoutMessage("История заказов повреждена: оформление отключено, чтобы не потерять данные.", true, false);
    return;
  }
  if (cart.length === 0) {
    setCheckoutMessage("Добавьте товары в корзину", true, false);
    return;
  }
  if (!isCartValid()) {
    setCheckoutMessage("В корзине есть неверная позиция (ID не найден или количество не целое положительное).", true, false);
    return;
  }

  //Поля формы
  const recipient = recipientInput.value.trim();
  const address = addressInput.value.trim();
  const payment = getSelectedPayment();

  if (recipient.length < 2) {
    setCheckoutMessage("Имя получателя: не менее 2 символов.", true, false);
    return;
  }
  if (address.length < 5) {
    setCheckoutMessage("Адрес доставки: не менее 5 символов.", true, false);
    return;
  }
  if (payment === null || !PAYMENT_METHODS.includes(payment)) {
    setCheckoutMessage("Выберите способ оплаты: Debit или Credit.", true, false);
    return;
  }

  //Фиксируем позиции заказа по ценам каталога на момент оформления
  const items = [];
  for (let i = 0; i < cart.length; i++) {
    const good = findGood(cart[i].productId);
    items.push({ productId: good.id, name: good.name, price: good.price, quantity: cart[i].quantity });
  }
  const order = {
    id: getNextOrderId(),
    createdAt: new Date().toISOString(),
    userEmail: profile.email,
    items: items,
    total: calculateCartTotal(),
    paymentMethod: payment,
    status: ORDER_STATUS
  };

  //Сначала сохраняем историю, и только после успеха очищаем корзину
  const newOrders = orders.concat([order]);
  if (!saveToStorage(KEY_ORDERS, newOrders)) {
    setCheckoutMessage("Не удалось сохранить заказ. Корзина не очищена.", true, false);
    return;
  }
  orders = newOrders;

  cart.length = 0;
  const cartSaved = saveToStorage(KEY_CART, cart);

  clearCheckoutFields();
  closeCheckout();
  setMessage(cartMessage, cartSaved ? "" : "Не удалось сохранить пустую корзину в браузере.", !cartSaved);
  refreshCart();
  refreshAccount();
  setCheckoutMessage("Заказ №" + order.id + " на " + formatPrice(order.total) +
    ". Учебный заказ создан. Оплата не выполнялась.", false, false);
}

//История заказов

function renderHistory() {
  historyList.textContent = "";

  if (!isLoggedIn) {
    return; //гость историю не видит
  }

  const userOrders = getUserOrders();
  if (userOrders.length === 0) {
    historyList.textContent = "Заказов пока нет";
    return;
  }

  for (let i = 0; i < userOrders.length; i++) {
    const order = userOrders[i];
    const date = new Date(order.createdAt);
    const dateText = Number.isNaN(date.getTime()) ? String(order.createdAt) : date.toLocaleString("ru-RU");

    let text = "Заказ №" + order.id + "\nДата: " + dateText + "\nТовары:\n";
    for (let j = 0; j < order.items.length; j++) {
      const item = order.items[j];
      text += "• " + item.name + " × " + item.quantity + " по " + formatPrice(item.price) + "\n";
    }
    text += "Итого: " + formatPrice(order.total) + "\nОплата: " + order.paymentMethod + "\nСтатус: " + order.status;

    const block = document.createElement("div"); //новый элемент для каждого заказа
    block.className = "order";
    block.textContent = text;
    historyList.appendChild(block);
  }
}

//Обработчики v3.0

navCatalog.addEventListener("click", function () {
  showSection("catalog");
});

navCart.addEventListener("click", function () {
  showSection("cart");
});

navAccount.addEventListener("click", function () {
  showSection("account");
});

navHistory.addEventListener("click", function () {
  showSection("history");
});

registerForm.addEventListener("submit", handleRegister);
loginForm.addEventListener("submit", handleLogin);
btnLogout.addEventListener("click", logout);

btnCheckout.addEventListener("click", openCheckout);
checkoutForm.addEventListener("submit", handleCheckoutSubmit);

btnBack.addEventListener("click", function () {
  closeCheckout();
  setCheckoutMessage("", false, false);
});

btnGoLogin.addEventListener("click", function () {
  showSection("account");
});

//Первый вывод при открытии страницы сначала грузим каталог, потом восстанавливаем данные
async function startApp() {
  catalogLoaded = await loadProducts();
  loadSavedData();
  if (catalogLoaded) {
    refreshCatalog();
  }
  refreshCart();
  refreshAccount();
  showSection("catalog");
}

startApp();
