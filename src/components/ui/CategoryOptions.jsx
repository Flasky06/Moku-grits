import { flattenTree } from '@/utils/categories'

// <option> list for any category <select>: groups, with their subcategories indented.
// `valueKey` picks what the option value is ('id' for admin forms, 'slug' for shop URLs).
export default function CategoryOptions({ categories, valueKey = 'id' }) {
  return flattenTree(categories).map((c) => (
    <option key={c.id} value={c[valueKey]}>
      {c.depth ? `   ${c.name}` : c.name}
    </option>
  ))
}
