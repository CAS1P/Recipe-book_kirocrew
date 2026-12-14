import { describe, it, expect } from 'vitest'
import { nextTick } from 'vue'
import { addCookbook, getCookbook } from './cookbooks'
import { recipes, addRecipe, getRecipe, deleteRecipe, removeRecipesOf, recipesIn } from './recipes'

function makeRecipe(name, cookbookId) {
  return {
    cookbookId,
    name,
    visibility: 'private',
    image: null,
    servings: 4,
    prepMinutes: 10,
    cookMinutes: 20,
    ovenTemp: null,
    fanOven: null,
    difficulty: null,
    ingredients: [{ amount: '200', unit: 'g', name: 'flour' }],
    steps: ['Mix everything'],
  }
}

describe('recipes store', () => {
  const bookId = addCookbook({ name: 'Recipe test book', description: '', color: null, image: null, folderId: null })

  it('adds a recipe and keeps the cookbook recipe count correct', () => {
    const id = addRecipe(makeRecipe('Pancakes', bookId))
    expect(getRecipe(id).name).toBe('Pancakes')
    expect(getCookbook(bookId).recipeCount).toBe(recipesIn(bookId).length)
    expect(getRecipe('missing-id')).toBeNull()
  })

  it('persists recipes to localStorage after changes', async () => {
    addRecipe(makeRecipe('Persisted soup', bookId))
    await nextTick()
    const saved = JSON.parse(localStorage.getItem('recipes'))
    expect(saved.some((r) => r.name === 'Persisted soup')).toBe(true)
  })

  it('filters recipes by cookbook', () => {
    const otherId = addCookbook({ name: 'Other book', description: '', color: null, image: null, folderId: null })
    addRecipe(makeRecipe('Only in other book', otherId))
    expect(recipesIn(bookId).every((r) => r.cookbookId === bookId)).toBe(true)
    expect(recipesIn(otherId).some((r) => r.name === 'Only in other book')).toBe(true)
  })

  it('deletes one recipe and updates the cookbook count', () => {
    const before = recipesIn(bookId).length
    const target = recipesIn(bookId)[0]
    deleteRecipe(target.id)
    expect(getRecipe(target.id)).toBeNull()
    expect(getCookbook(bookId).recipeCount).toBe(before - 1)
  })

  it('removes every recipe of a cookbook at once', () => {
    addRecipe(makeRecipe('Bulk 1', bookId))
    addRecipe(makeRecipe('Bulk 2', bookId))
    expect(recipesIn(bookId).length).toBeGreaterThan(0)
    removeRecipesOf(bookId)
    expect(recipesIn(bookId)).toHaveLength(0)
    expect(getCookbook(bookId).recipeCount).toBe(0)
    expect(recipes.length).toBeGreaterThan(0) // other cookbooks keep theirs
  })
})
