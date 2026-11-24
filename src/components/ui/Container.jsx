// Page width: full width on phones, up to 1280px on laptops, 1600px on large monitors and TVs.
export default function Container({ as: Tag = 'div', className = '', children }) {
  return <Tag className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 2xl:max-w-[100rem] ${className}`}>{children}</Tag>
}
