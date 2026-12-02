export type BreadcrumbItem = {
  label: string;
  href?: string;
};

type BreadcrumbsProps = {
  items: BreadcrumbItem[];
  className?: string;
};

export default function Breadcrumbs({
  items,
}: BreadcrumbsProps) {
  if (items.length === 0) {
    return null;
  }

  return (
   <div></div>
  );
}
