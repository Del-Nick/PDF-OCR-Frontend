import { authStatusPromise } from "../header/header.js";

const dropArea    = document.getElementById('drop-area');
const fileInput   = document.getElementById('file-input');
const fileSelectBtn  = document.getElementById('file-select');

const fileIcon = document.querySelector('#drop-area #user-file img');
const fileName = document.querySelector('#drop-area #user-file ul .filename');
const fileSize = document.querySelector('#drop-area #user-file ul .filesize');

const sliderDPIValue = document.getElementById('slider-value');
const sliderVolume = document.getElementById('volume-slider');
const sliderInfo = document.querySelector('.slider .info');

const uploadBtn = document.getElementById('upload-button');

const userFileContainer = document.getElementById('user-file');
const progressContainer = document.getElementById('progress-container');
const resultsContainer = document.getElementById('results-container');
let file;

//Отменяем поведение по умолчанию для drag'n'drop
['dragenter', 'dragover', 'dragleave', 'drop']
    .forEach(evt => dropArea.addEventListener(evt, preventDefaults, false));
function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

//Визуальная подсветка зоны при наведении
['dragenter', 'dragover']
    .forEach(evt => dropArea.addEventListener(evt, () => dropArea.classList.add('highlight'), false));
['dragleave', 'drop']
    .forEach(evt => dropArea.addEventListener(evt, () => dropArea.classList.remove('highlight'), false));

// Обработка «drop»
dropArea.addEventListener('drop', handleDrop, false);
function handleDrop(e) {
    const files = e.dataTransfer.files;
    handleFiles(files);
}

fileSelectBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => handleFiles(fileInput.files));

document.addEventListener('DOMContentLoaded', async function () {
    const isAuth = await authStatusPromise;
    if (!isAuth) {
        alert('Отправлять файлы на обработку могут только авторизованные пользователи. Сначала авторизуйтесь');
    }
})

function handleFiles(files) {
    if (files.length === 0) return;
    file = files[0];

    fileSelectBtn.disabled = true;
    uploadBtn.disabled = false
    generateFilePreview(userFileContainer, file.name, file.size);
}

function generateProgressBar() {
    // Динамически создаём прогресс-бар и текст статуса
    progressContainer.innerHTML = '';

    const progressBar = document.createElement('progress');

    progressBar.id = 'progress-bar';
    progressBar.max = 100;
    progressBar.value = 0;
    progressBar.style.width = '100%';
    progressBar.style.margin = '1em 0';

    const statusText = document.createElement('div');
    statusText.id = 'status-text';
    statusText.innerHTML = '<p>0/0     (0.0%)</p><p>Ожидает очереди</p>';

    // Вставляем в контейнер
    progressContainer.append(progressBar, statusText);
    progressContainer.classList.remove('hidden');

    return { progressBar, statusText };
}

uploadBtn.addEventListener('click', async function () {
    const url = 'http://127.0.0.1:8000/upload/';

    // Формируем FormData и шлём POST
    const formData = new FormData();
    formData.append('file', file);
    formData.append('dpi', sliderVolume.value.toString());

    let data;
    try {
        const res = await fetch(url, {
            method: 'POST',
            body: formData,
            credentials: 'include'
        });
        console.log(res);
        if (res.status === 401) {
            alert('Отправлять файлы на обработку могут только авторизованные пользователи');
            return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        data = await res.json();

        resultsContainer.innerHTML = '';

        const { task_id } = data;
        const { progressBar, statusText } = generateProgressBar();

        const ws = new WebSocket(`ws://127.0.0.1:8000/upload/${task_id}`);
        ws.onmessage = (msg) => {
            const { state, ...meta } = JSON.parse(msg.data);

            if (state === 'PROGRESS') {
                const { message, total, currentPage, percent } = meta;

                progressBar.value = parseFloat(percent);
                statusText.innerHTML = `<p>${currentPage}/${total}    (${parseFloat(percent).toFixed(2)}%)</p><p>${message}</p>`;
            }

            if (state === 'SUCCESS') {
                fileSelectBtn.disabled = false;
                uploadBtn.disabled = true;

                ws.close();

                // Очищаем контейнер с прогресс-баром, он больше не нужен
                progressContainer.innerHTML = '';
                progressContainer.classList.add('hidden');

                // Извлекаем все нужные данные
                const { file_id, filesize, processing_duration, filename } = meta;
                const previewUrl = `http://127.0.0.1:8000/upload/${file_id}`;

                generateFilePreview(resultsContainer, filename, filesize, processing_duration, previewUrl);
            }

            if (state === 'FAILURE') {
                ws.close();
                statusText.textContent = 'Ошибка ❌';
            }
        };

        ws.onerror = () => {
            statusText.innerHTML = 'Ошибка WebSocket';
        };

    } catch (err) {
        console.error('Ошибка загрузки:', err);
        statusText.innerHTML = 'Ошибка запуска задачи';
        return;
    }
})

sliderVolume.addEventListener('input', (e) => {
    let dpi = Math.round(e.target.value / 50) * 50
    sliderDPIValue.textContent = dpi.toString();
    sliderVolume.value = dpi;

    if (dpi <= 150) {
        sliderInfo.textContent = 'Самая быстрая обработка, но подходит только для документов с довольно крупным текстом. ' +
            'Мелкий текст будет проигнорирован'
    } else if (dpi <= 500) {
        sliderInfo.textContent = 'Оптимальное значение для большинства документов'
    } else if (dpi <= 800) {
        sliderInfo.textContent = 'Подходит для документов с довольно мелким, трудным для чтения текстом, но время ' +
            'обработки будет больше'
    } else {
        sliderInfo.textContent = 'Подходит для очень мелкого текста, но время обработки очень большое. Может пригодится ' +
            'только для нестандартных текстовых документов';
    }
})

function generateFilePreview(parent, filename, filesize, processing_duration = '', previewUrl = '') {
    // --- Создаем элемент для контейнера результатов ---
    const previewElement = document.createElement('a');
    if (previewUrl !== '') {
        previewElement.href = previewUrl;
    }
    previewElement.target = '_blank';
    previewElement.className = 'file-preview-flex';

    const iconElement = document.createElement('img');
    iconElement.src = '../images/pdf_icon.png'; // Укажите ваш путь
    iconElement.className = 'file-icon';
    iconElement.alt = 'иконка файла';

    const detailsContainer = document.createElement('div');
    detailsContainer.className = 'file-details';

    const fileNameElement = document.createElement('span');
    fileNameElement.className = 'file-name';
    fileNameElement.textContent = filename;

    const metaContainer = document.createElement('div');
    metaContainer.className = 'file-meta';

    const fileSizeElement = document.createElement('span');
    fileSizeElement.className = 'file-size';
    if (filesize < 1024){
        fileSizeElement.textContent = `${Math.round(file.size)} B`;
    } else if (filesize < 1024 * 1024) {
        fileSizeElement.textContent = `${(filesize/1024).toFixed(2)} KB`;
    } else {
        fileSizeElement.textContent = `${(filesize/1024/1024).toFixed(2)} MB`;
    }

    metaContainer.appendChild(fileSizeElement);

    if (processing_duration !== '') {
        const statusTextElement = document.createElement('span');
        statusTextElement.className = 'file-status-text';
        // Формируем текст как на скриншоте
        const duration = parseFloat(processing_duration).toFixed(2);
        statusTextElement.textContent = `Обработка выполнена за ${duration} с`;
        metaContainer.appendChild(statusTextElement);
    }

    detailsContainer.appendChild(fileNameElement);
    detailsContainer.appendChild(metaContainer);

    previewElement.appendChild(iconElement);
    previewElement.appendChild(detailsContainer);

    // Добавляем готовый результат в resultsContainer
    parent.appendChild(previewElement);
}
