// Глобальная переменная для хранения текущих координат
let currentCoords = null;

// Получаем элементы DOM
const getLocationBtn = document.getElementById('getLocation');
const coordinatesDisplay = document.getElementById('coordinates');

// Получаем местоположение пользователя
getLocationBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
        coordinatesDisplay.textContent = "Геолокация не поддерживается вашим браузером.";
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            currentCoords = {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
            };
            coordinatesDisplay.textContent = `Широта: ${currentCoords.latitude}, Долгота: ${currentCoords.longitude}`;
        },
        (error) => {
            let errorMessage = "Ошибка получения местоположения: ";
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage += "Пользователь отказал в доступе к геолокации.";
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage += "Информация о местоположении недоступна.";
                    break;
                case error.TIMEOUT:
                    errorMessage += "Время запроса на получение местоположения истекло.";
                    break;
                default:
                    errorMessage += "Неизвестная ошибка.";
                    break;
            }
            coordinatesDisplay.textContent = errorMessage;
        }
    );
});

// Логика LocalStorage
const lsForm = document.getElementById('localStorageForm');
const lsCommentInput = document.getElementById('comment');
const lsDataDisplay = document.getElementById('localStorageData');

// Функция для отображения данных из LocalStorage
function displayLocalStorageData() {
    const savedData = JSON.parse(localStorage.getItem('geoComments')) || [];
    lsDataDisplay.innerHTML = '<h3>Сохраненные данные (LocalStorage):</h3>';
    if (savedData.length === 0) {
        lsDataDisplay.innerHTML += '<p>Нет сохраненных данных.</p>';
        return;
    }
    const list = document.createElement('ul');
    savedData.forEach((item, index) => {
        const listItem = document.createElement('li');
        listItem.textContent = `Комментарий: "${item.comment}" → Координаты: (${item.latitude}, ${item.longitude})`;
        list.appendChild(listItem);
    });
    lsDataDisplay.appendChild(list);
}

// Сохраняем данные в LocalStorage
lsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!currentCoords) {
        alert("Сначала определите ваше местоположение!");
        return;
    }
    const comment = lsCommentInput.value.trim();
    if (!comment) {
        alert("Введите комментарий!");
        return;
    }

    const newEntry = {
        comment: comment,
        latitude: currentCoords.latitude,
        longitude: currentCoords.longitude,
        timestamp: new Date().toLocaleString()
    };

    const existingData = JSON.parse(localStorage.getItem('geoComments')) || [];
    existingData.push(newEntry);
    localStorage.setItem('geoComments', JSON.stringify(existingData));

    lsCommentInput.value = ''; // Очищаем поле ввода
    displayLocalStorageData(); // Обновляем отображение
});

// Показываем существующие данные при загрузке страницы
displayLocalStorageData();

// Логика IndexedDB
const idbForm = document.getElementById('indexedDBForm');
const idbCommentInput = document.getElementById('indexedDBComment');
const showIdbDataBtn = document.getElementById('showIndexedDBData');
const idbDataDisplay = document.getElementById('indexedDBData');

let db; // Здесь будет храниться наше подключение к базе данных

// Открываем или создаем базу данных IndexedDB
const openRequest = indexedDB.open('GeoStorageDB', 1); // Имя и версия

// Это событие выполняется, если база данных создается или ее версия обновляется
openRequest.onupgradeneeded = function(event) {
    db = event.target.result;
    // Создаем хранилище объектов (как таблицу) с названием 'geoComments'
    const objectStore = db.createObjectStore('geoComments', { keyPath: 'id', autoIncrement: true });
    // Создаем индекс для поиска по комментариям
    objectStore.createIndex('comment', 'comment', { unique: false });
    console.log("Хранилище объектов и индекс созданы.");
};

// Это событие выполняется при успешном открытии базы данных
openRequest.onsuccess = function(event) {
    db = event.target.result;
    console.log("База данных успешно открыта.");
};

openRequest.onerror = function(event) {
    console.error("Ошибка базы данных: " + event.target.errorCode);
};

// Сохраняем данные в IndexedDB
idbForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!currentCoords) {
        alert("Сначала определите ваше местоположение!");
        return;
    }
    const comment = idbCommentInput.value.trim();
    if (!comment) {
        alert("Введите комментарий!");
        return;
    }

    // Начинаем транзакцию записи
    const transaction = db.transaction(['geoComments'], 'readwrite');
    const objectStore = transaction.objectStore('geoComments');

    const newEntry = {
        comment: comment,
        latitude: currentCoords.latitude,
        longitude: currentCoords.longitude,
        timestamp: new Date().toLocaleString()
    };

    const addRequest = objectStore.add(newEntry);

    addRequest.onsuccess = function() {
        idbCommentInput.value = ''; // Очищаем поле ввода
        console.log("Данные добавлены в IndexedDB.");
        alert("Данные успешно сохранены в IndexedDB!");
    };
    
    addRequest.onerror = function() {
        console.error("Ошибка добавления данных: ", addRequest.error);
        alert("Ошибка при сохранении в IndexedDB!");
    };
});

// Показываем данные из IndexedDB
showIdbDataBtn.addEventListener('click', () => {
    const transaction = db.transaction(['geoComments'], 'readonly');
    const objectStore = transaction.objectStore('geoComments');
    const request = objectStore.getAll(); // Получаем все записи

    request.onsuccess = function() {
        const allData = request.result;
        idbDataDisplay.innerHTML = '<h3>Сохраненные данные (IndexedDB):</h3>';
        if (allData.length === 0) {
            idbDataDisplay.innerHTML += '<p>Нет сохраненных данных.</p>';
            return;
        }
        const list = document.createElement('ul');
        allData.forEach(item => {
            const listItem = document.createElement('li');
            listItem.textContent = `Комментарий: "${item.comment}" → Координаты: (${item.latitude}, ${item.longitude}) [${item.timestamp}]`;
            list.appendChild(listItem);
        });
        idbDataDisplay.appendChild(list);
    };

    request.onerror = function() {
        console.error("Ошибка получения данных: ", request.error);
    };
});