import SearchResults from "./SearchResults.jsx";

export default async function SearchPage({ searchParams }) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  return <SearchResults key={query} initialQuery={query} />;
}
