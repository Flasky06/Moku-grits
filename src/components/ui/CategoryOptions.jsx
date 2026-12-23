import { buildCategoryTree } from '@/utils/categories'

// <option> list for any category <select>. A main category with subcategories becomes a bold
// heading: first the main category itself, then its subcategories. One without is a plain option.
// `filter`: the list filters products, where picking a main category includes everything in it.
export default function CategoryOptions({ categories, filter = false }) {
  return buildCategoryTree(categories).map((group) =>
    group.children.length ? (
      <optgroup key={group.id} label={group.name}>
        <option value={group.id}>{filter ? `All ${group.name}` : `${group.name} (main category)`}</option>
        {group.children.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </optgroup>
    ) : (
      <option key={group.id} value={group.id} className="font-bold">
        {group.name}
      </option>
    ),
  )
}
