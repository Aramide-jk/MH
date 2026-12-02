import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { asAreaId, asDishId, asOfferId, asVendorId, ngn } from "@mealhrs/domain";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CustomerContextProvider } from "@/lib/customer-context";
import { ReelsFeed, type ReelFeeds } from "./reels-feed";
import { useCartStore } from "@/features/cart/cart-store";

beforeAll(()=>{class Observer{observe(){} disconnect(){}};vi.stubGlobal("IntersectionObserver",Observer);Object.defineProperties(HTMLElement.prototype,{setPointerCapture:{value:vi.fn()},hasPointerCapture:{value:vi.fn(()=>false)},releasePointerCapture:{value:vi.fn()}});});
const item={id:"post",vendor:{id:asVendorId("vendor-amaka"),name:"Amaka's Kitchen",handle:"@Amaka",slug:"amakas-kitchen",publicArea:"Ikotun",verified:true},caption:"Fresh food",media:{kind:"image" as const,src:"/assets/hero-jollof.png",width:960,height:1280,alt:"Jollof"},engagement:{likes:2,comments:1,saves:0},meal:{dishId:asDishId("dish"),offerId:asOfferId("offer"),name:"Jollof",imageUrl:"/assets/hero-jollof.png",price:ngn(3500),offerStatus:"available" as const}};
const feeds:ReelFeeds={"area-ikotun":{near_me:[item],following:[item],explore_nigeria:[item]},"area-egbe":{near_me:[item],following:[item],explore_nigeria:[item]},"area-ikeja":{near_me:[],following:[item],explore_nigeria:[item]}};
describe("ReelsFeed",()=>{it("toggles Follow state",()=>{render(<CustomerContextProvider initialAreas={[{id:asAreaId("area-ikotun"),name:"Ikotun",state:"Lagos"},{id:asAreaId("area-egbe"),name:"Egbe",state:"Lagos"},{id:asAreaId("area-ikeja"),name:"Ikeja",state:"Lagos"}]}><ReelsFeed feeds={feeds}/></CustomerContextProvider>);const follow=screen.getByRole("button",{name:"Follow"});fireEvent.click(follow);expect(screen.getAllByRole("button",{name:"Following"}).find(button=>button.getAttribute("aria-pressed")==="true")).toBeDefined();});});
describe("Reels location",()=>{it("falls back to Explore Nigeria when browser location is unavailable",async()=>{render(<CustomerContextProvider initialAreas={[{id:asAreaId("area-ikotun"),name:"Ikotun",state:"Lagos"}]}><ReelsFeed feeds={feeds}/></CustomerContextProvider>);await waitFor(()=>expect(screen.getByRole("button",{name:"Explore Nigeria"})).toHaveAttribute("aria-pressed","true"));expect(screen.getByRole("button",{name:/Change location\. Location unavailable/})).toBeInTheDocument();});});
describe("Reels nearby availability",()=>{it("explains when the selected area has no nearby kitchens before showing nationwide food",async()=>{const nationwide={...item,id:"nationwide-post",caption:"Popular food across Nigeria"};const emptyNearbyFeeds:ReelFeeds={"area-ikeja":{near_me:[],following:[],explore_nigeria:[nationwide]}};render(<CustomerContextProvider initialAreas={[{id:asAreaId("area-ikeja"),name:"Ikeja",state:"Lagos"}]}><ReelsFeed feeds={emptyNearbyFeeds}/></CustomerContextProvider>);await waitFor(()=>expect(screen.getByRole("button",{name:"Explore Nigeria"})).toHaveAttribute("aria-pressed","true"));fireEvent.click(screen.getByRole("button",{name:"Near Me"}));expect(screen.getByRole("heading",{name:"No kitchens are delivering to Ikeja yet"})).toBeInTheDocument();expect(screen.getByRole("button",{name:"Change location"})).toBeInTheDocument();expect(screen.queryByText("Popular food across Nigeria")).not.toBeInTheDocument();fireEvent.click(screen.getAllByRole("button",{name:"Explore Nigeria"}).at(-1)!);await waitFor(()=>expect(screen.getByText("Popular food across Nigeria")).toBeInTheDocument());});});
describe("Reels engagement",()=>{
  it("loads persisted comments and posts a signed-in comment",async()=>{
    const fetchMock=vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({comments:3,items:[{id:"comment-1",author:{name:"Teni"},body:"Saved me a plate!"}]})))
      .mockResolvedValueOnce(new Response(JSON.stringify({comment:{id:"comment-2",author:{name:"You"},body:"Looks delicious"},engagement:{likes:2,comments:4,liked:false}})));
    vi.stubGlobal("fetch",fetchMock);
    render(<CustomerContextProvider initialIsSignedIn initialAreas={[{id:asAreaId("area-ikotun"),name:"Ikotun",state:"Lagos"}]}><ReelsFeed feeds={feeds}/></CustomerContextProvider>);
    fireEvent.click(screen.getByRole("button",{name:"Comments"}));
    expect(screen.getByRole("status")).toHaveTextContent("Loading comments");
    await screen.findByText("Saved me a plate!");
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/social/posts/post/comments",expect.objectContaining({credentials:"same-origin"}));
    fireEvent.change(screen.getByLabelText("Add a comment"),{target:{value:"Looks delicious"}});
    fireEvent.click(screen.getByRole("button",{name:"Post"}));
    await screen.findByText("Looks delicious");
    expect(fetchMock).toHaveBeenLastCalledWith("/api/v1/social/posts/post/comments",expect.objectContaining({method:"POST",body:JSON.stringify({body:"Looks delicious"})}));
  });
  it("posts likes and uses the returned engagement state",async()=>{
    const fetchMock=vi.fn().mockResolvedValue(new Response(JSON.stringify({likes:9,comments:1,liked:true})));
    vi.stubGlobal("fetch",fetchMock);
    render(<CustomerContextProvider initialIsSignedIn initialAreas={[{id:asAreaId("area-ikotun"),name:"Ikotun",state:"Lagos"}]}><ReelsFeed feeds={feeds}/></CustomerContextProvider>);
    fireEvent.click(screen.getByRole("button",{name:"Like"}));
    await waitFor(()=>expect(screen.getByRole("button",{name:"Like"})).toHaveAttribute("aria-pressed","true"));
    expect(screen.getByText("9")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/social/posts/post/like",expect.objectContaining({method:"POST",credentials:"same-origin"}));
  });
  it("asks guests to sign in without changing engagement",()=>{
    const fetchMock=vi.fn();
    vi.stubGlobal("fetch",fetchMock);
    render(<CustomerContextProvider initialAreas={[{id:asAreaId("area-ikotun"),name:"Ikotun",state:"Lagos"}]}><ReelsFeed feeds={feeds}/></CustomerContextProvider>);
    fireEvent.click(screen.getByRole("button",{name:"Like"}));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Sign in to like posts");
    fireEvent.click(screen.getByRole("button",{name:"Comments"}));
    expect(screen.getByRole("link",{name:"Sign in"})).toHaveAttribute("href","/auth");
  });
});
describe("Reels sharing",()=>{it("opens the share sheet with local contacts and actions",()=>{render(<CustomerContextProvider initialAreas={[{id:asAreaId("area-ikotun"),name:"Ikotun",state:"Lagos"}]}><ReelsFeed feeds={feeds}/></CustomerContextProvider>);fireEvent.click(screen.getByRole("button",{name:"Share"}));expect(screen.getByRole("heading",{name:"Send this food story"})).toBeInTheDocument();expect(screen.getByRole("button",{name:/Amara/})).toBeInTheDocument();fireEvent.click(screen.getByRole("button",{name:"Repost"}));expect(screen.getByRole("status")).toHaveTextContent("Reposted in this frontend preview");});});
describe("Reels cart action",()=>{it("adds an immediate meal from the quick-order sheet",()=>{useCartStore.getState().clear();render(<CustomerContextProvider initialAreas={[{id:asAreaId("area-ikotun"),name:"Ikotun",state:"Lagos"}]}><ReelsFeed feeds={feeds}/></CustomerContextProvider>);fireEvent.click(screen.getByRole("button",{name:/Jollof/}));fireEvent.click(screen.getByRole("button",{name:"Add to order"}));expect(useCartStore.getState().cart?.items[0]?.offerId).toBe(asOfferId("offer"));});});
describe("Reels carousel",()=>{it("changes slides with dots and focused arrow keys",()=>{const carouselItem={...item,id:"carousel-post",media:{kind:"carousel" as const,items:[{kind:"image" as const,src:"/assets/hero-jollof.png",width:960,height:1280,alt:"First plate"},{kind:"image" as const,src:"/assets/hero-egusi.png",width:960,height:1280,alt:"Second plate"},{kind:"image" as const,src:"/assets/hero-jollof.png",width:960,height:1280,alt:"Third plate"}]}};const carouselFeeds:ReelFeeds={"area-ikotun":{near_me:[carouselItem],following:[carouselItem],explore_nigeria:[carouselItem]}};render(<CustomerContextProvider initialAreas={[{id:asAreaId("area-ikotun"),name:"Ikotun",state:"Lagos"}]}><ReelsFeed feeds={carouselFeeds}/></CustomerContextProvider>);const region=screen.getByRole("group",{name:/Photo carousel, slide 1 of 3/});fireEvent.click(screen.getByRole("button",{name:"Show photo 2 of 3"}));expect(screen.getByRole("group",{name:/slide 2 of 3/})).toBeInTheDocument();fireEvent.click(screen.getByRole("button",{name:"Show photo 3 of 3"}));expect(screen.getByRole("group",{name:/slide 3 of 3/})).toBeInTheDocument();region.focus();fireEvent.keyDown(region,{key:"ArrowLeft"});expect(screen.getByRole("group",{name:/slide 2 of 3/})).toBeInTheDocument();});});
describe("Reels carousel swipe",()=>{it("changes slides on a horizontal swipe",()=>{const carouselItem={...item,id:"swipe-carousel",media:{kind:"carousel" as const,items:[{kind:"image" as const,src:"/assets/hero-jollof.png",width:960,height:1280,alt:"First plate"},{kind:"image" as const,src:"/assets/egusi-pounded-yam.png",width:960,height:1280,alt:"Second plate"}]}};const carouselFeeds:ReelFeeds={"area-ikotun":{near_me:[carouselItem],following:[carouselItem],explore_nigeria:[carouselItem]}};render(<CustomerContextProvider initialAreas={[{id:asAreaId("area-ikotun"),name:"Ikotun",state:"Lagos"}]}><ReelsFeed feeds={carouselFeeds}/></CustomerContextProvider>);const region=screen.getByRole("group",{name:/Photo carousel, slide 1 of 2/});fireEvent.pointerDown(region,{clientX:220,clientY:120});fireEvent.pointerUp(region,{clientX:120,clientY:122});expect(screen.getByRole("group",{name:/Photo carousel, slide 2 of 2/})).toBeInTheDocument();});});
