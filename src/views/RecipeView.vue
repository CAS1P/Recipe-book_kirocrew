<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { getCookbook } from '../stores/cookbooks'
import { deleteRecipe, getRecipe } from '../stores/recipes'

const route = useRoute()
const router = useRouter()

const recipe = computed(() => getRecipe(route.params.id))
const book = computed(() => (recipe.value ? getCookbook(recipe.value.cookbookId) : null))

// Back to the cookbook the recipe lives in (falls back to the list of cookbooks)
const backTo = computed(() =>
  book.value ? { name: 'cookbook', params: { id: book.value.id } } : { name: 'cookbooks' },
)

// ---- Times -------------------------------------------------------------
const prep = computed(() => Number(recipe.value?.prepMinutes) || 0)
const cook = computed(() => Number(recipe.value?.cookMinutes) || 0)
const total = computed(() => prep.value + cook.value)

function formatMinutes(min) {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
}

// ---- Other details -----------------------------------------------------
const difficulty = computed(() => {
  const d = recipe.value?.difficulty
  return d ? d.charAt(0).toUpperCase() + d.slice(1) : ''
})

const oven = computed(() => {
  const r = recipe.value
  if (!r?.ovenTemp) return ''
  return r.fanOven ? `${r.ovenTemp} °C, fan oven` : `${r.ovenTemp} °C`
})

const ingredients = computed(() => recipe.value?.ingredients ?? [])
const steps = computed(() => recipe.value?.steps ?? [])

// ---- Favourite star (saved on the recipe itself, like in CookbookView) --
function toggleFavourite() {
  if (recipe.value) recipe.value.favourite = !recipe.value.favourite
}

// ---- Delete ------------------------------------------------------------
const confirming = ref(false)

function remove() {
  const target = backTo.value // work this out before the recipe is gone
  deleteRecipe(recipe.value.id)
  router.push(target)
}
</script>

<template>
  <main class="recipe-page">
    <RouterLink :to="backTo" class="back-link">
      Back to {{ book ? book.name : 'my cookbooks' }}
    </RouterLink>

    <article v-if="recipe" class="recipe">
      <header class="recipe-head">
        <div class="title-row">
          <h1>{{ recipe.name }}</h1>
          <button
            type="button"
            class="star"
            :class="{ on: recipe.favourite }"
            :aria-pressed="!!recipe.favourite"
            :aria-label="recipe.favourite ? 'Remove from favourites' : 'Add to favourites'"
            @click="toggleFavourite"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 17l-5.6 3 1.3-6.2L3 9.5l6.3-.7L12 3Z"
                :fill="recipe.favourite ? 'currentColor' : 'none'"
                stroke="currentColor"
                stroke-width="2"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </div>

      <div class="toolbar">
        <RouterLink to="/create" class="button button-small">New cookbook</RouterLink>
        <button v-if="!folder" type="button" class="button button-quiet button-small" @click="showFolderForm = !showFolderForm">
          New folder
        </button>
        <template v-if="folder && !renaming">
          <button type="button" class="button button-quiet button-small" @click="startRename">Rename folder</button>
          <button type="button" class="button button-quiet button-small" @click="confirmingFolder = true">Delete folder</button>
        </template>
      </div>

      <img v-if="recipe.image" :src="recipe.image" :alt="`Picture of ${recipe.name}`" class="photo" />

        <ul class="facts" aria-label="Recipe details">
          <li v-if="prep">
            <span class="fact-label">Prep</span>
            <span class="fact-value">{{ formatMinutes(prep) }}</span>
          </li>
          <li v-if="cook">
            <span class="fact-label">Cooking</span>
            <span class="fact-value">{{ formatMinutes(cook) }}</span>
          </li>
          <li v-if="prep && cook">
            <span class="fact-label">Total</span>
            <span class="fact-value">{{ formatMinutes(total) }}</span>
          </li>
          <li v-if="recipe.servings">
            <span class="fact-label">Servings</span>
            <span class="fact-value">{{ recipe.servings }}</span>
          </li>
          <li v-if="difficulty">
            <span class="fact-label">Difficulty</span>
            <span class="fact-value">{{ difficulty }}</span>
          </li>
          <li v-if="oven">
            <span class="fact-label">Oven</span>
            <span class="fact-value">{{ oven }}</span>
          </li>
          <li>
            <span class="fact-label">Visibility</span>
            <span class="fact-value">{{ recipe.visibility === 'public' ? 'Public' : 'Private' }}</span>
          </li>
        </ul>
      </header>


      <div class="columns">


        <section class="card" aria-labelledby="steps-title">
          <h2 id="steps-title">Steps</h2>
          <ol v-if="steps.length" class="steps">
            <li v-for="(step, i) in steps" :key="i">{{ step }}</li>
          </ol>
          <p v-else class="hint">No steps added.</p>
        </section>
        
        <section class="card" aria-labelledby="ingredients-title">
          <h2 id="ingredients-title">Ingredients</h2>
          <ul v-if="ingredients.length" class="ingredients">
            <li v-for="(ing, i) in ingredients" :key="i">
              <span v-if="ing.amount || ing.unit" class="amount">{{ [ing.amount, ing.unit].filter(Boolean).join(' ') }}</span>
              {{ ing.name }}
            </li>
          </ul>
          <p v-else class="hint">No ingredients added.</p>
        </section>


      </div>

      <footer class="actions">
        <button v-if="!confirming" type="button" class="button button-quiet button-small" @click="confirming = true">
          Delete recipe
        </button>

        <div v-else class="confirm" role="group" aria-label="Delete recipe">
          <p>Delete “{{ recipe.name }}”? This can’t be undone.</p>
          <button type="button" class="button button-danger button-small" @click="remove">Yes, delete recipe</button>
          <button type="button" class="button button-quiet button-small" @click="confirming = false">Keep recipe</button>
        </div>
      </footer>
    </article>

    <template v-else>
      <h1>Recipe not found</h1>
      <p class="hint">This recipe doesn’t exist any more.</p>
    </template>
  </main>
</template>

<style scoped>
.recipe-page {
  max-width: 1000px;
  margin: 0 auto;
  padding: 1.25rem 1.25rem 3rem;
}

.back-link {
  display: inline-block;
  padding: 0.4rem 0;
  color: #7a2e4d;
  font-weight: 600;
  text-decoration: none;
}
.back-link:hover { text-decoration: underline; }
.back-link:focus-visible {
  outline: 3px solid #d99a1c;
  outline-offset: 2px;
}

.recipe-head { margin-top: 0.75rem; }

.title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.star {
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0.4rem;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--ink-soft);
  cursor: pointer;
}
.star svg { width: 100%; height: 100%; }
.star:hover,
.star.on { color: #d99a1c; }
.star:focus-visible {
  outline: 3px solid #d99a1c;
  outline-offset: 2px;
}

.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 1.25rem 0 0;
  padding: 0;
  list-style: none;
}
.facts li {
  display: flex;
  flex-direction: column;
  min-width: 6.5rem;
  padding: 0.6rem 0.9rem;
  border: 2px solid var(--ink);
  border-radius: var(--radius);
}
.fact-label {
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-soft);
}
.fact-value { font-size: 1.1rem; font-weight: 700; }

.photo {
  display: block;
  width: 100%;
  max-height: 28rem;
  margin-top: 1.5rem;
  object-fit: cover;
  border-radius: var(--radius);
}

.columns {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 1.5rem;
  margin-top: 1.5rem;
  align-items: start;
}

.card {
  padding: 1.25rem 1.5rem;
  border: 2px solid var(--ink);
  border-radius: var(--radius);
}
.card h2 { margin: 0 0 0.75rem; font-size: 1.35rem; }

.ingredients { margin: 0; padding: 0; list-style: none; }
.ingredients li { margin: 0; padding: 0.45rem 0; border-bottom: 1px solid var(--ink-soft); }
.ingredients li:last-child { border-bottom: 0; }
.amount { font-weight: 700; margin-right: 0.25rem; }

.steps { margin: 0; padding-left: 1.4rem; }
.steps li { margin: 0 0 0.9rem; padding-left: 0.25rem; line-height: 1.5; }
.steps li::marker { font-weight: 700; color: #7a2e4d; }

.actions { margin-top: 2rem; }
.confirm { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.confirm p { margin: 0; flex-basis: 100%; }

@media (max-width: 760px) {
  .columns { grid-template-columns: 1fr; }
}
</style>
