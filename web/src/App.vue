<script setup>
import { onMounted, ref } from "vue";

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8080";
const notes = ref([]);
const title = ref("");
const body = ref("");
const error = ref("");

async function load() {
  error.value = "";
  try {
    const response = await fetch(`${apiUrl}/notes`);
    if (!response.ok) throw new Error(`status ${response.status}`);
    notes.value = await response.json();
  } catch (failure) {
    error.value = `Could not load notes: ${failure.message}`;
  }
}

async function add() {
  error.value = "";
  try {
    const response = await fetch(`${apiUrl}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title.value, body: body.value }),
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
    title.value = "";
    body.value = "";
    await load();
  } catch (failure) {
    error.value = `Could not save note: ${failure.message}`;
  }
}

onMounted(load);
</script>

<template>
  <main>
    <h1>Notes</h1>
    <form @submit.prevent="add">
      <input v-model="title" placeholder="Title" required maxlength="200" />
      <input v-model="body" placeholder="Body" />
      <button type="submit">Add</button>
    </form>
    <p v-if="error" class="error">{{ error }}</p>
    <ul>
      <li v-for="note in notes" :key="note.id">
        <strong>{{ note.title }}</strong>
        <span> {{ note.body }}</span>
      </li>
    </ul>
  </main>
</template>

<style>
body {
  margin: 0;
  font-family: system-ui, sans-serif;
}
main {
  padding: 1rem 2rem;
}
form {
  display: flex;
  gap: 0.5rem;
}
.error {
  color: #b00020;
}
</style>
