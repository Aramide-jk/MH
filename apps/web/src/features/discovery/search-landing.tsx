"use client";

import type { MealListing } from "@mealhrs/contracts";
import { Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Status } from "@/components/ui/status";
import { ResultRow } from "./result-row";
import styles from "./discovery.module.css";

const initialRecentSearches = [
  { label: "Jollof rice", query: "jollof" },
  { label: "Egusi", query: "egusi" },
  { label: "Small chops", query: "small-chops" },
] as const;
type RecentSearch = (typeof initialRecentSearches)[number];

const categories = [
  { src: "/assets/hero-jollof.png", alt: "Rice meals", label: "Rice meals", slug: "rice" },
  { src: "/assets/egusi-pounded-yam.png", alt: "Soups and swallow", label: "Soups & swallow", slug: "soups" },
  { src: "/assets/bakery-drop.png", alt: "Bakes and snacks", label: "Bakes & snacks", slug: "bakes" },
] as const;

export function SearchLanding({ firstMeal }: Readonly<{ firstMeal: MealListing | undefined }>) {
  const [recentSearches, setRecentSearches] = useState<readonly RecentSearch[]>(initialRecentSearches);

  return (
    <div className="page">
      <section className={styles.searchHero}>
        <p className={styles.eyebrow}>Find your next meal</p>
        <h1>Search food, kitchens and pre-orders</h1>
        <form className={styles.searchBox} action="/search/results">
          <Search className={styles.searchIcon} />
          <input name="q" defaultValue="jollof" aria-label="Search MealHrs" />
          <Button className={styles.searchSubmit} type="submit">Search</Button>
        </form>
      </section>
      <div className={styles.stackLg}>
        {recentSearches.length ? (
          <section>
            <div className={styles.sectionTitle}>
              <h2>Recent searches</h2>
              <Button variant="ghost" size="sm" type="button" onClick={() => setRecentSearches([])}>Clear</Button>
            </div>
            <div className={styles.horizontalChips}>
              {recentSearches.map((search) => <Link className={styles.chip} href={`/search/results?q=${search.query}`} key={search.query}>{search.label}</Link>)}
            </div>
          </section>
        ) : null}
        <section>
          <div className={styles.sectionTitle}><h2>Browse by category</h2></div>
          <div className={styles.categoryGrid}>
            {categories.map((category) => <Link className={styles.categoryCircle} href={`/categories/${category.slug}`} key={category.slug}><Image src={category.src} alt={category.alt} width={172} height={172} /><span>{category.label}</span></Link>)}
          </div>
        </section>
        {firstMeal ? (
          <section>
            <div className={styles.sectionTitle}><h2>Serving Ikotun now</h2><Link href="/search/results">See all</Link></div>
            <div className={styles.resultList}><ResultRow href={`/dishes/${firstMeal.dish.id}`} imageUrl={firstMeal.dish.imageUrl} imageAlt={firstMeal.dish.name} title={firstMeal.dish.name} description={`${firstMeal.vendor.name} · 25–35 min`} meta={<Status>Available now</Status>} /></div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
