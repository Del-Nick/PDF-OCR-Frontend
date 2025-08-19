import { authStatusPromise } from "../header/header.js";

const loginFormContainer = document.getElementById('login-form-container');
const registerFormContainer = document.getElementById('register-form-container');
const showRegisterLink = document.getElementById('show-register-link');
const showLoginLink = document.getElementById('show-login-link');

// Получаем сами формы для обработки отправки
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

// Получаем поля паролей из формы регистрации для проверки
const passwordField = document.getElementById('register-password');
const confirmPasswordField = document.getElementById('register-password-confirm');


showRegisterLink.addEventListener('click', (event) => {
    event.preventDefault();
    loginFormContainer.classList.add('hidden');
    registerFormContainer.classList.remove('hidden');
});

showLoginLink.addEventListener('click', (event) => {
    event.preventDefault();
    registerFormContainer.classList.add('hidden');
    loginFormContainer.classList.remove('hidden');
});


// Обработчик для формы ВХОДА
loginForm.addEventListener('submit', async (event) => {
    event.preventDefault(); // Предотвращаем стандартную отправку формы

    const formData = new FormData(loginForm);
    const data = Object.fromEntries(formData.entries());

    const dataToSend = {
        email: loginForm.querySelector('[name="email"]').value,
        password: loginForm.querySelector('[name="password"]').value
    };

    try {
        const response = await fetch('http://127.0.0.1:8000/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(dataToSend)
        });

        if (response.ok) {
            const result = await response.json();
            // Здесь может быть редирект на другую страницу:
            window.location.href = '/upload/';
        } else {
            // Обработка ошибок от сервера (например, "неверный пароль")
            alert('Ошибка входа. Проверьте логин и пароль.');
        }
    } catch (error) {
        alert('Не удалось связаться с сервером.');
    }
});


// Обработчик для формы РЕГИСТРАЦИИ
registerForm.addEventListener('submit', async (event) => {
    event.preventDefault(); // Предотвращаем стандартную отправку формы

    /*
     * ===================================================================
     * ТРЕБОВАНИЕ 1: ПРОВЕРКА СОВПАДЕНИЯ ПАРОЛЕЙ
     * ===================================================================
     */
    if (passwordField.value !== confirmPasswordField.value) {
        alert('Пароли не совпадают!');
        return; // Прерываем выполнение функции, если пароли не совпали
    }

    const formData = new FormData(registerForm);
    const data = Object.fromEntries(formData.entries());

    // Удаляем поле подтверждения пароля, оно не нужно на бэкенде
    delete data['password-confirm'];

    const dataToSend = {
        email: registerForm.querySelector('[name="email"]').value,
        password: registerForm.querySelector('[name="password"]').value
    };

    try {
        const response = await fetch('http://127.0.0.1:8000/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(dataToSend)
        });

        if (response.ok) {
            const result = await response.json();
            alert('Вы успешно зарегистрированы! Теперь можете войти.');
            // Автоматически переключаем на форму входа
            showLoginLink.click();
        } else {
            alert('Ошибка регистрации. Возможно, такой пользователь уже существует.');
        }
    } catch (error) {
        alert('Не удалось связаться с сервером.');
    }
});