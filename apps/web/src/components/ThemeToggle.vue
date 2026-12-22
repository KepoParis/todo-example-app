<script setup lang="ts">
import { MoonIcon, SunIcon } from "@lucide/vue";
import { useDark, useToggle } from "@vueuse/core";
import { Button } from "@/components/ui/button";

// Follows the system theme until the user picks one; toggles `.dark` on <html>.
const isDark = useDark();
const toggleDark = useToggle(isDark);
</script>

<template>
  <Button
    variant="ghost"
    size="icon"
    :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
    @click="toggleDark()"
  >
    <SunIcon v-if="isDark" />
    <MoonIcon v-else />
  </Button>
</template>
