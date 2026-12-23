// Page width: full width on phones, up to 1280px on small laptops, 1600px on
// large laptops, 1728px on monitors and TVs.
export default function Container({ as: Tag = 'div', className = '', children }) {
  return <Tag className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 2xl:max-w-[100rem] min-[112.5rem]:max-w-[108rem] ${className}`}>{children}</Tag>
}
