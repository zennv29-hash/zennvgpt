// Menggunakan model efisien OpenAI terbaru
const MODEL_NAME = "gpt-4o-mini"; 
let conversationHistory = [];

// Otomatis cek & load API Key yang tersimpan di browser saat web dibuka
window.onload = function() {
    const savedKey = localStorage.getItem("gh_openai_key");
    if (savedKey) {
        document.getElementById("apiKeyInput").value = savedKey;
        document.getElementById("apiKeyInput").placeholder = "API Key Aktif (Aman)";
    }
};

// Fungsi menyimpan API Key di memori browser lokal (bukan di file github)
function saveApiKey() {
    const key = document.getElementById("apiKeyInput").value.trim();
    if (key) {
        localStorage.setItem("gh_openai_key", key);
        alert("API Key tersimpan aman di browser Anda!");
    } else {
        localStorage.removeItem("gh_openai_key");
        alert("API Key dihapus.");
    }
}

// Menangani klik tombol Enter untuk mengirim pesan
function handleKeyPress(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

// Fungsi utama mengirim pesan ke OpenAI
async function sendMessage() {
    const apiKey = localStorage.getItem("gh_openai_key") || document.getElementById("apiKeyInput").value.trim();
    const inputEl = document.getElementById("userInput");
    const messageText = inputEl.value.trim();

    // Validasi input & API Key
    if (!apiKey) {
        alert("Mohon masukkan dan klik 'Simpan Key' terlebih dahulu di atas!");
        return;
    }
    if (!messageText) return;

    // Tampilkan chat user ke layar
    appendMessage("user", messageText);
    inputEl.value = ""; // Bersihkan teks input
    
    // Masukkan ke log history memori AI
    conversationHistory.push({ role: "user", content: messageText });

    // Munculkan status loading berpikir
    const loader = document.getElementById("typingIndicator");
    loader.classList.remove("hidden");
    scrollChatToBottom();

    try {
        // Request koneksi langsung menggunakan Fetch API ke OpenAI Endpoint
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: MODEL_NAME,
                messages: conversationHistory,
                temperature: 0.7
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error ? data.error.message : "Gagal menyambung ke OpenAI API.");
        }

        const aiReply = data.choices[0].message.content;
        
        // Cetak jawaban AI di layar
        appendMessage("assistant", aiReply);
        conversationHistory.push({ role: "assistant", content: aiReply });

    } catch (error) {
        console.error(error);
        appendMessage("system", `System Error: ${error.message}`);
    } finally {
        // Sembunyikan status loading kembali
        loader.classList.add("hidden");
        scrollChatToBottom();
    }
}

// Komponen pembuat elemen HTML pesan baru di layar
function appendMessage(sender, text) {
    const chatBox = document.getElementById("chatBox");
    const msgWrapper = document.createElement("div");
    msgWrapper.className = `message-wrapper ${sender}`;

    let icon = "fa-robot";
    if(sender === "user") icon = "fa-user";
    if(sender === "system") icon = "fa-triangle-exclamation";

    const avatarHtml = `<div class="avatar"><i class="fa-solid ${icon}"></i></div>`;
    
    // Parsing Markdown otomatis menggunakan Marked.js jika respon dari AI
    const contentHtml = (sender === "assistant") 
        ? marked.parse(text) 
        : `<p>${text.replace(/\n/g, '<br>')}</p>`;

    msgWrapper.innerHTML = `
        ${avatarHtml}
        <div class="message-bubble">
            ${contentHtml}
        </div>
    `;

    chatBox.appendChild(msgWrapper);
    scrollChatToBottom();
}

function scrollChatToBottom() {
    const chatBox = document.getElementById("chatBox");
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Fungsi menghapus layar percakapan
function clearChat() {
    if (confirm("Hapus seluruh riwayat chat saat ini?")) {
        conversationHistory = [];
        const chatBox = document.getElementById("chatBox");
        chatBox.innerHTML = `
            <div class="message-wrapper assistant">
                <div class="avatar"><i class="fa-solid fa-robot"></i></div>
                <div class="message-bubble"><p>Chat dibersihkan. Ada yang bisa saya bantu lagi?</p></div>
            </div>
        `;
    }
}