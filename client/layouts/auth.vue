<template>
  <div class="flex min-h-screen flex-col items-center justify-center px-4 py-10">
    <NuxtLink to="/" class="mb-8 flex items-center gap-2 text-2xl font-extrabold tracking-tight">
      <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">Q</span>
      QuizDeck
    </NuxtLink>
    <main id="main" class="card w-full max-w-md p-6 sm:p-8">
      <slot />
    </main>
  </div>
</template>
