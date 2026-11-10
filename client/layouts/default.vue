<script setup lang="ts">
import type { IconName } from '~/utils/icons'

const auth = useAuthStore()
const route = useRoute()
const toast = useToast()

interface NavItem {
  to: string
  label: string
  icon: IconName
  auth?: boolean
}

const NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/library', label: 'Library', icon: 'library', auth: true },
  { to: '/explore', label: 'Explore', icon: 'globe' },
  { to: '/decks/new', label: 'Create', icon: 'plus', auth: true },
]

const items = computed(() => NAV.filter((item) => !item.auth || auth.isAuthenticated))

const isActive = (to: string) => (to === '/' ? route.path === '/' : route.path.startsWith(to))

async function logout() {
  await auth.logout()
  toast.info('You have been logged out.')
  await navigateTo('/')
}
</script>

<template>
  <div class="min-h-screen md:flex">
    <a
      href="#main"
      class="sr-only-focusable fixed left-2 top-2 z-[70] rounded-md bg-focus px-3 py-2 font-semibold text-bg"
    >
      Skip to content
    </a>

    <!-- Desktop sidebar -->
    <aside
      class="sticky top-0 hidden h-screen w-60 shrink-0 flex-col justify-between border-r border-surface/60 bg-surface-sunken/40 px-3 py-5 md:flex"
    >
      <div class="flex flex-col gap-8">
        <NuxtLink to="/" class="flex items-center gap-2 px-3 text-xl font-extrabold tracking-tight">
          <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white"
            >Q</span
          >
          QuizDeck
        </NuxtLink>

        <nav aria-label="Main">
          <ul class="flex flex-col gap-1">
            <li v-for="item in items" :key="item.to">
              <NuxtLink
                :to="item.to"
                class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
                :class="
                  isActive(item.to)
                    ? 'bg-surface text-white'
                    : 'text-muted hover:bg-surface/60 hover:text-white'
                "
                :aria-current="isActive(item.to) ? 'page' : undefined"
              >
                <AppIcon :name="item.icon" />
                {{ item.label }}
              </NuxtLink>
            </li>
          </ul>
        </nav>
      </div>

      <div v-if="auth.user" class="flex flex-col gap-1">
        <NuxtLink
          to="/profile"
          class="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-surface/60"
          :class="{ 'bg-surface': isActive('/profile') }"
        >
          <UserAvatar :name="auth.user.username" />
          <span class="min-w-0">
            <span class="block truncate text-sm font-semibold">{{ auth.user.username }}</span>
            <span class="block truncate text-xs text-muted">{{ auth.user.email }}</span>
          </span>
        </NuxtLink>
        <button
          type="button"
          class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface/60 hover:text-white"
          @click="logout"
        >
          <AppIcon name="logout" />
          Log out
        </button>
      </div>
      <div v-else class="flex flex-col gap-2 px-1">
        <AppButton to="/auth/signup" block>Sign up free</AppButton>
        <AppButton to="/auth/login" variant="secondary" block>Log in</AppButton>
      </div>
    </aside>

    <!-- Mobile top bar -->
    <header
      class="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-surface/60 bg-bg/95 px-4 backdrop-blur md:hidden"
    >
      <NuxtLink to="/" class="flex items-center gap-2 text-lg font-extrabold">
        <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-sm"
          >Q</span
        >
        QuizDeck
      </NuxtLink>
      <NuxtLink v-if="auth.user" to="/profile" aria-label="Your profile">
        <UserAvatar :name="auth.user.username" size="sm" />
      </NuxtLink>
      <AppButton v-else to="/auth/login" size="sm" variant="secondary">Log in</AppButton>
    </header>

    <main id="main" tabindex="-1" class="min-w-0 flex-1 pb-20 outline-none md:pb-0">
      <VerifyEmailBanner />
      <slot />
    </main>

    <!-- Mobile bottom navigation -->
    <nav
      aria-label="Main"
      class="fixed inset-x-0 bottom-0 z-40 border-t border-surface/60 bg-bg/95 backdrop-blur md:hidden"
    >
      <ul class="grid" :style="{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }">
        <li v-for="item in items" :key="item.to">
          <NuxtLink
            :to="item.to"
            class="flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium"
            :class="isActive(item.to) ? 'text-white' : 'text-muted'"
            :aria-current="isActive(item.to) ? 'page' : undefined"
          >
            <AppIcon :name="item.icon" :size="22" />
            {{ item.label }}
          </NuxtLink>
        </li>
      </ul>
    </nav>
  </div>
</template>
