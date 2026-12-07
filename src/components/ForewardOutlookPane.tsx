import React, { useState, useEffect, useMemo, useRef } from "react";
import { Sparkles, Bookmark, Pencil, Check, Share2, FileText, Send, Loader2, HelpCircle, Compass, User, Cpu, Truck, Globe, Leaf, Square, Trash2, CornerDownLeft, CornerDownRight, ArrowDown, Minus, X, Filter, Search } from "lucide-react";
import { supabase } from "../lib/supabase";
import { ChatSources } from "./ChatSources";
import { MarketGenieMarkdown } from "./ReportView";
import { FORWARD_OUTLOOK_MODULE_ID, API_URL } from "../constants";
import { BubbleMapSection } from "./BubbleMapSection";
import NoteModal from "./NoteModal";

interface ForewardOutlookPaneProps {
  onReturn: () => void;
  clientId: string;
  industry: string;
  userId: string;
  clientName?: string;
  navigatedItemId?: string | null;
  onClearNavigatedItem?: () => void;
  onSwitchToDecisionIntelligence?: (query: string, tab: string, label: string, returnLabel: string) => void;
}

export interface SourceItem {
  id: string;
  source_name: string;
  details: string;
  category: "Research & Development" | "Innovation" | "Capital investment" | "Patent";
  date: string;
  organization?: string;
  source_url?: string;
}

export interface TrendItem {
  id: string;
  title: string;
  sector: "Consumer" | "Technology" | "Supply chain" | "Product" | "Sustainability";
  term: "Near-Term" | "Mid-Term" | "Long-Term";
  r: number;
  angle: number;
  summary: string;
  country: string;
  source_type: string;
  source_published_date: string;
  impact_level: "Critical" | "High" | "Medium" | "Low";
  business_impact: string[];
  textAnchor: "start" | "end" | "middle";
  dx: number;
  dy: number;
  confidence: "High" | "Medium" | "Low";
  signalsCount: number;
  newInLastWeek?: number;
  created_at?: string;
  dotSize?: number;
  trendStatus: "Trending up" | "Stable" | "Emerging";
  statValue1: string;
  statValue2: string;
  sparklinePath: string;
  sources: SourceItem[];
}

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: Date;
  sources?: (string | { title: string; url: string })[];
}

export const RADAR_TRENDS: TrendItem[] = [
  {
    id: "hyper-personalization",
    title: "Hyper-Personalization",
    sector: "Consumer",
    term: "Near-Term",
    r: 135,
    angle: 168,
    summary: "Leveraging real-time behavioral data, context tracking, and advanced machine learning models to deliver tailored product offerings, custom loyalty incentives, and adaptive user flows across all digital channels. Early adopters are observing a substantial 15% increase in customer lifetime value alongside significantly higher retention metrics. By constantly adjusting client incentives to live micro-intent signals, the ecosystem ensures a frictionless and deeply localized digital journey for every individual participant.",
    country: "Global",
    source_type: "Market Report",
    source_published_date: "2026-07-12T00:00:00Z",
    impact_level: "High",
    business_impact: [
      "Requires integration of real-time event streaming platforms into core customer portals.",
      "Requires strict user consent controls to maintain compliance with upcoming regional privacy acts.",
      "Boosts organic conversion rates by delivering high-relevancy incentives at the exact moment of decision."
    ],
    textAnchor: "end",
    dx: -22,
    dy: 4,
    confidence: "High",
    signalsCount: 15,
    trendStatus: "Trending up",
    statValue1: "15 systems integrated",
    statValue2: "$145M allocated",
    sparklinePath: "M0 14 L8 10 L16 12 L24 6 L32 8 L40 2",
    sources: [
      {
        id: "hp-s1",
        source_name: "Stanford AI Lab Research",
        details: "Behavioral sequence modeling for sub-second personalized incentives.",
        category: "Research & Development",
        date: "Jul 10"
      },
      {
        id: "hp-s2",
        source_name: "OmniChannel Retail Corp",
        details: "US Patent US9821B: Real-time contextual client recommendation routing.",
        category: "Patent",
        date: "Jun 29"
      },
      {
        id: "hp-s3",
        source_name: "Sequoia Growth Seed",
        details: "$14.2M Series A funding in PersonifyAI personalization toolkit.",
        category: "Capital investment",
        date: "Jun 14"
      },
      {
        id: "hp-s4",
        source_name: "Dynamic Flow Systems",
        details: "Production launch of adaptive checkout journeys across 450 endpoints.",
        category: "Innovation",
        date: "May 30"
      }
    ]
  },
  {
    id: "clean-fragrance",
    title: "Clean Fragrance",
    sector: "Consumer",
    term: "Near-Term",
    r: 145,
    angle: 152,
    summary: "Formulating hypoallergenic, non-toxic, and transparently sourced scent profiles that cater to growing consumer demand for clean wellness and eco-certified ingredients. Formulators are eliminating petrochemical fixatives in favor of green chemistry and ethically harvested botanicals. Consumers actively track batch traceability and allergen disclosures via interactive packaging QR codes.",
    country: "Global",
    source_type: "Market Intelligence",
    source_published_date: "2026-07-14T00:00:00Z",
    impact_level: "High",
    business_impact: [
      "Accelerates transition to bio-based and sustainable fragrance formulations.",
      "Requires certification verification across entire botanical harvesting chains.",
      "Attracts premium clean-wellness consumer cohorts with higher margin profiles."
    ],
    textAnchor: "end",
    dx: -22,
    dy: 4,
    confidence: "High",
    signalsCount: 9,
    trendStatus: "Trending up",
    statValue1: "9 active formulations",
    statValue2: "$65M market cap",
    sparklinePath: "M0 14 L8 10 L16 12 L24 6 L32 8 L40 2",
    sources: [
      {
        id: "cf-s1",
        source_name: "Clean Beauty Global Forum",
        details: "Surge in clean fragrance adoption among Gen Z and millennial consumer cohorts.",
        category: "Research & Development",
        date: "Jul 14"
      },
      {
        id: "cf-s2",
        source_name: "Botanical Chemistry Labs",
        details: "Bio-synthesized fragrance molecules achieving 24-hour scent longevity without petrochemical phthalates.",
        category: "Innovation",
        date: "Jun 28"
      },
      {
        id: "cf-s3",
        source_name: "EcoScent Capital",
        details: "$18.5M Series A funding for sustainable, traceable aroma supply chains.",
        category: "Capital investment",
        date: "Jun 10"
      }
    ]
  },
  {
    id: "predictive-churn",
    title: "Predictive Churn",
    sector: "Consumer",
    term: "Mid-Term",
    r: 215,
    angle: 156,
    summary: "Deploying predictive AI models to analyze micro-interaction telemetry, transaction drop-offs, and engagement pauses to accurately flag high-risk friction points before subscriber churn materializes. These automated models trigger preemptive corrective actions such as highly personalized loyalty boosts or specialized support flows. This proactive stance enables brand managers to strategically deploy limited promotional budgets while maintaining stable consumer cohort behaviors.",
    country: "North America",
    source_type: "Industry Analysis",
    source_published_date: "2026-06-28T00:00:00Z",
    impact_level: "Medium",
    business_impact: [
      "Allows loyalty teams to preemptively allocate retention budget to high-value users.",
      "Reduces aggregate customer acquisition cost by stabilizing the existing subscriber base.",
      "Demands continuous retraining of model pipelines to reflect evolving seasonal behavior."
    ],
    textAnchor: "end",
    dx: -22,
    dy: -2,
    confidence: "Medium",
    signalsCount: 9,
    trendStatus: "Stable",
    statValue1: "9 active channels",
    statValue2: "$48M total value",
    sparklinePath: "M0 12 L10 14 L20 10 L30 11 L40 9",
    sources: [
      {
        id: "pc-s1",
        source_name: "Customer Science Journal",
        details: "Friction signatures and predictive metrics in non-contractual user spaces.",
        category: "Research & Development",
        date: "Jun 22"
      },
      {
        id: "pc-s2",
        source_name: "Telecom Retention Systems",
        details: "Patent application for automatic retention benefit routing engines.",
        category: "Patent",
        date: "Jun 11"
      },
      {
        id: "pc-s3",
        source_name: "RetainML Acquisition",
        details: "$42M private capital buyout of predictive retention SaaS provider.",
        category: "Capital investment",
        date: "May 28"
      }
    ]
  },
  {
    id: "dynamic-rewards",
    title: "Dynamic Rewards",
    sector: "Consumer",
    term: "Long-Term",
    r: 295,
    angle: 148,
    summary: "Employing algorithmic systems to dynamically adjust reward point values, redemption multipliers, and catalog thresholds in real-time based on current supply chain inventories, seasonal demand spikes, and individual user histories. This elastic pricing model optimizes outstanding points balance sheet liabilities for operators while offering highly relevant offload options to consumers. The dynamic engine creates a responsive incentive layer that shifts dynamically with marketplace velocity.",
    country: "Global",
    source_type: "Academic Research",
    source_published_date: "2026-05-15T00:00:00Z",
    impact_level: "High",
    business_impact: [
      "Optimizes liability and balances outstanding points sheets during peak financial quarters.",
      "Delivers localized redemption options dynamically to offload slow-moving physical inventories.",
      "Creates complex predictive models of point inflation that require actuarial validation."
    ],
    textAnchor: "end",
    dx: -22,
    dy: 4,
    confidence: "Low",
    signalsCount: 6,
    trendStatus: "Emerging",
    statValue1: "6 test markets",
    statValue2: "$18M dynamic pool",
    sparklinePath: "M0 16 L10 13 L20 15 L30 11 L40 8",
    sources: [
      {
        id: "dr-s1",
        source_name: "Actuarial Science Studies",
        details: "Dynamic point valuation algorithms and outstanding balance liability models.",
        category: "Research & Development",
        date: "Jun 18"
      },
      {
        id: "dr-s2",
        source_name: "Dynamic Loyalty Ledger",
        details: "US Patent US99121B: Real-time inventory-driven point conversion shifts.",
        category: "Patent",
        date: "May 25"
      },
      {
        id: "dr-s3",
        source_name: "Loyalty Ventures Seed",
        details: "$18M backing to deploy elastic point exchange protocols.",
        category: "Capital investment",
        date: "May 10"
      }
    ]
  },
  {
    id: "api-first",
    title: "API-First",
    sector: "Technology",
    term: "Near-Term",
    r: 125,
    angle: 118,
    summary: "Architecting loyalty and customer experience services as headless, API-first microservices to allow rapid integration across retail websites, mobile apps, and third-party partner portals. This decoupled modular architecture isolates high-traffic presentation layers from stable transactional backends, slashing the release cycles for localized rewards, accelerating merchant partner onboarding, and unlocking multi-channel digital touchpoints without breaking core platform consensus.",
    country: "European Union",
    source_type: "Tech Framework",
    source_published_date: "2026-07-10T00:00:00Z",
    impact_level: "High",
    business_impact: [
      "Enables headless commerce patterns that isolate frontend design from transaction backends.",
      "Slashes partner onboarding time from months to days through standardized developer sandboxes.",
      "Demands high-availability API gateways with edge rate-limiting and robust security definitions."
    ],
    textAnchor: "end",
    dx: -22,
    dy: 4,
    confidence: "High",
    signalsCount: 22,
    trendStatus: "Trending up",
    statValue1: "22 APIs published",
    statValue2: "$85M developer spend",
    sparklinePath: "M0 15 L8 12 L16 14 L24 8 L32 9 L40 3",
    sources: [
      {
        id: "af-s1",
        source_name: "Headless Architecture Alliance",
        details: "Decoupled customer state machines and standardized API schemas.",
        category: "Research & Development",
        date: "Jul 05"
      },
      {
        id: "af-s2",
        source_name: "OmniLink Connect",
        details: "Low-latency microservices bridging brick-and-mortar register transactions.",
        category: "Innovation",
        date: "Jun 20"
      },
      {
        id: "af-s3",
        source_name: "Integration Capital Group",
        details: "$50M Series B inside API integration and rate limiting gateways.",
        category: "Capital investment",
        date: "Jun 02"
      }
    ]
  },
  {
    id: "subscription-tiers",
    title: "Subscription Tiers",
    sector: "Technology",
    term: "Mid-Term",
    r: 205,
    angle: 132,
    summary: "Introducing premium, recurring membership structures that sit on top of standard loyalty point layers to provide guaranteed rewards, free priority logistics, and early access to highly anticipated product lines. This model fosters a predictable recurring revenue stream while establishing a highly dedicated tier of top-quartile customer advocates. By prioritizing immediate high-value benefits over long-term point accruals, brands elevate immediate engagement and drive significant wallet share.",
    country: "Global",
    source_type: "Whitepaper",
    source_published_date: "2026-06-14T00:00:00Z",
    impact_level: "Medium",
    business_impact: [
      "Establishes a highly predictable stream of recurring monthly membership revenue.",
      "Creates a strong premium self-segmentation among the top 10% of high-value consumers.",
      "Requires coordination of cross-functional inventory channels to fulfill guaranteed priority shipping."
    ],
    textAnchor: "end",
    dx: -22,
    dy: -2,
    confidence: "Medium",
    signalsCount: 11,
    trendStatus: "Stable",
    statValue1: "11 programs live",
    statValue2: "$110M monthly MRR",
    sparklinePath: "M0 13 L10 11 L20 14 L30 10 L40 7",
    sources: [
      {
        id: "st-s1",
        source_name: "McKinsey Premium Reports",
        details: "Consumer behavior shifting from points to direct premium benefits.",
        category: "Research & Development",
        date: "Jun 09"
      },
      {
        id: "st-s2",
        source_name: "Priority Logistics Corp",
        details: "Patent application for automated queue priority in regional hubs.",
        category: "Patent",
        date: "May 14"
      },
      {
        id: "st-s3",
        source_name: "SubHub Venture Partners",
        details: "$25M investment in subscription billing orchestrator.",
        category: "Capital investment",
        date: "May 02"
      }
    ]
  },
  {
    id: "blockchain-web3",
    title: "Blockchain / Web3",
    sector: "Technology",
    term: "Long-Term",
    r: 295,
    angle: 124,
    summary: "Minting tokenized loyalty and reward assets on energy-efficient ledger networks to provide verifiable, interoperable digital collectibles and co-branded partner items with absolute consumer ownership. This open architecture enables secure peer-to-peer exchanges and secondary market trading while maintaining perfect transaction transparency and ledger security. By transitioning loyalty points to decentralized digital assets, brands open up novel avenues for cross-brand collaborations and web3-native communities.",
    country: "Global",
    source_type: "Consensus Report",
    source_published_date: "2026-04-02T00:00:00Z",
    impact_level: "Low",
    business_impact: [
      "Explores new communities of digital-native collectors and Web3 ecosystems.",
      "Demands careful legal compliance review regarding custody, tax reporting, and secondary trading fees.",
      "Requires robust smart-contract auditing to protect loyalty points ledger security."
    ],
    textAnchor: "start",
    dx: 22,
    dy: 4,
    confidence: "Low",
    signalsCount: 4,
    trendStatus: "Emerging",
    statValue1: "4 pilot ledgers",
    statValue2: "$2.5M dev grants",
    sparklinePath: "M0 17 L10 16 L20 18 L30 15 L40 14",
    sources: [
      {
        id: "bw-s1",
        source_name: "Ethereum Climate Initiative",
        details: "Analysis of Proof of Stake carbon metrics for multi-brand points ledgers operating on decentralized networks. This research highlights the significant reduction in energy consumption achieved by modern blockchain protocols, making them a viable and sustainable foundation for enterprise-level loyalty programs.",
        category: "Research & Development",
        date: "May 11"
      },
      {
        id: "bw-s2",
        source_name: "Tokenized Rewards Inc",
        details: "New patent for cross-network sovereign points swapping logic using smart contract bridges. The technology allows users to seamlessly exchange loyalty assets between different brand ecosystems without a central intermediary, empowering consumers with true ownership and liquidity of their reward portfolios.",
        category: "Patent",
        date: "Apr 28"
      },
      {
        id: "bw-s3",
        source_name: "Polkadot Ecosystem Grants",
        details: "$2M strategic grant focused on building low-fee rewards bridges for interoperable digital assets. This funding supports developers in creating the necessary infrastructure for cross-chain loyalty redemption, fostering a more connected and efficient reward economy across various parachain networks.",
        category: "Capital investment",
        date: "Apr 15"
      }
    ]
  },
  {
    id: "realtime-points",
    title: "Real-time Points Engines",
    sector: "Supply chain",
    term: "Mid-Term",
    r: 215,
    angle: 96,
    summary: "Implementing globally distributed transactional point-of-sale systems to reconcile, verify, and synchronize loyalty point balances across physical and digital storefronts with sub-second latency. This real-time processing prevents duplicate redemption exploits, increases trust, and triggers immediate post-purchase interactive notifications. Powered by highly resilient database engines, this synchronized state layer supports a seamless and dependable omnichannel customer experience.",
    country: "Global",
    source_type: "Systems Architecture",
    source_published_date: "2026-07-05T00:00:00Z",
    impact_level: "High",
    business_impact: [
      "Prevents double-redemption exploits across mobile and physical retail channels.",
      "Improves customer trust by instantly displaying point gains in push notifications.",
      "Demands globally replicated low-latency database nodes like Google Cloud Spanner."
    ],
    textAnchor: "start",
    dx: 22,
    dy: 4,
    confidence: "High",
    signalsCount: 16,
    trendStatus: "Trending up",
    statValue1: "16 database instances",
    statValue2: "$38M node scale",
    sparklinePath: "M0 15 L10 12 L20 11 L30 6 L40 3",
    sources: [
      {
        id: "rt-s1",
        source_name: "MIT Distributed Systems",
        details: "Research on global single-instance state consensus algorithms optimized for distributed checkout registers. This study explores techniques for maintaining strict ACID compliance across thousands of geo-replicated edge nodes, ensuring that loyalty point balances are updated with absolute accuracy in real-time.",
        category: "Research & Development",
        date: "Jun 28"
      },
      {
        id: "rt-s2",
        source_name: "Spanner Sync Engine",
        details: "Technical deep-dive into millisecond-scale transactional locking protocols specifically designed for live ledger accounts. The implementation leverages atomic clocks for external consistency, allowing for high-throughput concurrent updates to millions of customer wallets without the risk of double-spending or stale data reads.",
        category: "Innovation",
        date: "Jun 14"
      },
      {
        id: "rt-s3",
        source_name: "POS Sync Systems Fund",
        details: "$30M Series C funding round to scale high-throughput register databases for global retail conglomerates. The investment aims to bridge the gap between physical storefronts and digital loyalty platforms by deploying localized edge compute nodes that can process complex reward logic at the speed of light.",
        category: "Capital investment",
        date: "May 22"
      }
    ]
  },
  {
    id: "coalition-networks",
    title: "Coalition Networks",
    sector: "Supply chain",
    term: "Long-Term",
    r: 285,
    angle: 83,
    summary: "Building robust, cross-industry reward alliances that let consumers accumulate high-value points at everyday locations—like transit networks, grocery chains, and local services—and redeem them within a shared partner catalogue. This multi-tenant network approach increases the perceived utility and velocity of program points while offering deep insights into cross-category consumer behavior. Complex underlying clearinghouses securely settle inter-partner balances behind the scenes to maintain financial equilibrium.",
    country: "Asia-Pacific",
    source_type: "Strategic Review",
    source_published_date: "2026-05-20T00:00:00Z",
    impact_level: "Medium",
    business_impact: [
      "Dramatically increases the utility and perceived value of loyalty program points.",
      "Requires complex financial clearinghouses to settle partner-to-partner balance transfers.",
      "Unlocks massive cross-partner user behavioral datasets for shared marketing campaigns."
    ],
    textAnchor: "end",
    dx: -22,
    dy: 4,
    confidence: "Medium",
    signalsCount: 12,
    trendStatus: "Stable",
    statValue1: "12 network nodes",
    statValue2: "$45M clearing pool",
    sparklinePath: "M0 13 L10 14 L20 12 L30 9 L40 7",
    sources: [
      {
        id: "cn-s1",
        source_name: "Harvard Business Case",
        details: "Inter-industry loyalty networks and consumer friction mitigation.",
        category: "Research & Development",
        date: "Jun 01"
      },
      {
        id: "cn-s2",
        source_name: "Unified Partner catalog",
        details: "Standardized partner payload schemas for shared rewards catalogs.",
        category: "Innovation",
        date: "May 18"
      },
      {
        id: "cn-s3",
        source_name: "Coalition Capital Group",
        details: "$45M Seed funding for regional multi-brand settlement clearinghouses.",
        category: "Capital investment",
        date: "May 05"
      }
    ]
  },
  {
    id: "embedded-fintech",
    title: "Embedded Fintech",
    sector: "Product",
    term: "Near-Term",
    r: 135,
    angle: 48,
    summary: "The platform seamlessly embeds bank-grade financial services directly into the customer loyalty mobile app, creating a unified and frictionless user experience. Customers can access co-branded digital payment cards, make secure transactions, and leverage embedded financial products without leaving the app. Integrated micro-credit checkout lines enable eligible users to finance purchases instantly at the point of sale, improving affordability while encouraging higher spending and repeat engagement. By combining loyalty, payments, and credit within a single digital ecosystem, the platform enhances customer convenience, strengthens brand loyalty, and unlocks new revenue opportunities for both retailers and financial institutions.",
    country: "Southeast Asia",
    source_type: "Fintech Analysis",
    source_published_date: "2026-07-11T00:00:00Z",
    impact_level: "High",
    business_impact: [
      "Increases average order size by providing instant, point-integrated buy-now-pay-later credit.",
      "Establishes a primary digital wallet presence, keeping transaction data in-house.",
      "Requires strict licensing, anti-money laundering compliance, and bank partnership overhead."
    ],
    textAnchor: "end",
    dx: -26,
    dy: 4,
    confidence: "High",
    signalsCount: 18,
    trendStatus: "Trending up",
    statValue1: "18 rounds tracked",
    statValue2: "$340M total deployed",
    sparklinePath: "M 0 16 Q 10 4 20 8 T 40 2",
    sources: [
      {
        id: "ef-s1",
        source_name: "Trukkr",
        details: "Series B funding round focused on accelerating freight matching expansion into the GCC market. The capital will be used to enhance real-time logistics tracking and integrate embedded payment solutions for regional carrier networks, driving significant digital transformation in local supply chains.",
        category: "Capital investment",
        date: "Jul 08"
      },
      {
        id: "ef-s2",
        source_name: "Waseel Logistics",
        details: "Series A investment for a Riyadh-based warehousing SaaS provider. This expansion phase aims to scale their cloud-managed storage infrastructure and implement AI-driven inventory forecasting tools, enabling smaller retailers to access enterprise-grade fulfillment capabilities within the Saudi market.",
        category: "Capital investment",
        date: "Jul 03"
      },
      {
        id: "ef-s3",
        source_name: "Fatura",
        details: "Bridge funding round aimed at strengthening last-mile delivery operations across the UAE. The funds are earmarked for developing proprietary route optimization algorithms and deploying a fleet of eco-friendly delivery vehicles to meet the surging demand for sub-hour fulfillment in urban centers.",
        category: "Capital investment",
        date: "Jun 27"
      },
      {
        id: "ef-s4",
        source_name: "Adaptive Credit Routing Engine",
        details: "US Patent US1085A covers real-time checkout credit splitter algorithms designed for high-volume consumer portals. This technology allows for dynamic evaluation of user creditworthiness at the exact moment of purchase, routing transactions through optimal lending partners to maximize approval rates and minimize merchant risk.",
        category: "Patent",
        date: "Jun 15"
      },
      {
        id: "ef-s5",
        source_name: "Fintech Integration Institute",
        details: "New guidelines for bank-grade API compliance specifically tailored for consumer-facing wallet integrations. These standards ensure robust data encryption, sub-second transaction latency, and seamless interoperability between traditional banking cores and modern loyalty application frameworks.",
        category: "Research & Development",
        date: "May 20"
      }
    ]
  },
  {
    id: "gamification",
    title: "Gamification",
    sector: "Product",
    term: "Mid-Term",
    r: 205,
    angle: 61,
    summary: "Integrating immersive mini-games, interactive streak trackers, and community leaderboard challenges directly into the shopping journey to turn transactional retail moments into engaging habitual experiences. Consumers are rewarded with micro-incentives, exclusive badges, and social recognitions that keep them returning to the app outside of standard purchasing cycles. This sustained engagement builds powerful psychological ties with the brand and creates prime opportunities for seasonal co-branded campaigns.",
    country: "Global",
    source_type: "Product Study",
    source_published_date: "2026-06-18T00:00:00Z",
    impact_level: "Medium",
    business_impact: [
      "Boosts daily active app usage metrics by shifting focus from transactional to habitual engagement.",
      "Allows brand partners to sponsor seasonal interactive gameplay challenges.",
      "Requires continuous content development and narrative updates to keep gameplay engaging."
    ],
    textAnchor: "start",
    dx: 22,
    dy: 4,
    confidence: "Medium",
    signalsCount: 10,
    trendStatus: "Stable",
    statValue1: "10 active modules",
    statValue2: "$12M funding capital",
    sparklinePath: "M0 14 L10 15 L20 11 L30 12 L40 8",
    sources: [
      {
        id: "gm-s1",
        source_name: "Game Mechanics Lab",
        details: "Experimental study on habit loops and user dopamine response triggers inside standard transactional retail portals. The research identifies specific gameplay elements, such as immediate visual feedback and variable reward schedules, that significantly enhance long-term user retention and platform stickiness.",
        category: "Research & Development",
        date: "Jun 11"
      },
      {
        id: "gm-s2",
        source_name: "QuestRewards System",
        details: "Implementation of a sophisticated streak tracking mechanism for gamified micro-incentives across a multi-tenant partner network. This system allows brands to define custom user missions and seasonal milestones that reward consistent engagement with exclusive digital badges and high-value point multipliers.",
        category: "Innovation",
        date: "Jun 02"
      },
      {
        id: "gm-s3",
        source_name: "EngageMedia Funding",
        details: "$12M Series A capital injection to fuel the development of next-generation casual mini-game engines for enterprise loyalty platforms. The investment will focus on creating a plug-and-play SDK that allows retailers to easily deploy immersive gameplay experiences without extensive custom coding.",
        category: "Capital investment",
        date: "May 18"
      }
    ]
  },
  {
    id: "sustainability-rewards",
    title: "Sustainability Rewards",
    sector: "Sustainability",
    term: "Near-Term",
    r: 140,
    angle: 16,
    summary: "Directly rewarding carbon-offset purchases, reusable packaging returns, and local low-emission delivery choices using high-value loyalty points to drive verified eco-conscious customer behavior. This programmatic alignment of customer actions with corporate ESG objectives builds authentic brand affinity and meets demanding regulatory disclosure frameworks. Integrated third-party audit channels automatically log and certify each sustainable action to guarantee environmental integrity.",
    country: "European Union",
    source_type: "ESG Framework",
    source_published_date: "2026-07-09T00:00:00Z",
    impact_level: "High",
    business_impact: [
      "Aligns corporate brand values with positive climate-conscious actions.",
      "Meets upcoming ESG reporting guidelines and carbon accounting legislation requirements.",
      "Requires integration with accredited third-party carbon and packaging verification databases."
    ],
    textAnchor: "end",
    dx: -22,
    dy: 4,
    confidence: "High",
    signalsCount: 15,
    trendStatus: "Trending up",
    statValue1: "15 accredited partners",
    statValue2: "$15M green fund",
    sparklinePath: "M0 15 L10 11 L20 12 L30 6 L40 2",
    sources: [
      {
        id: "sr-s1",
        source_name: "ESG Retail Advisory Council",
        details: "Comprehensive framework for measuring circular economic choices directly inside reward transaction tables. This initiative provides retailers with standardized metrics for tracking verified carbon-offset purchases and reusable packaging returns, aligning loyalty program outcomes with global ESG reporting goals.",
        category: "Research & Development",
        date: "Jul 02"
      },
      {
        id: "sr-s2",
        source_name: "Carbon Verification Systems",
        details: "Successful patent application for automated retail packaging recycling scanners that integrate directly with existing POS systems. The technology uses advanced computer vision to identify and certify the return of reusable containers, instantly crediting the user's loyalty account with sustainable reward points.",
        category: "Patent",
        date: "Jun 19"
      },
      {
        id: "sr-s3",
        source_name: "GreenTech Venture Fund",
        details: "$15M Series A backing into specialized EcoPoints software integrations for major European grocery chains. The funding round will accelerate the deployment of climate-aligned reward modules that incentivize low-emission delivery choices and verify local sourcing for every item in the shopping cart.",
        category: "Capital investment",
        date: "Jun 05"
      }
    ]
  },
  {
    id: "experiential-redemption",
    title: "Experiential Redemption",
    sector: "Sustainability",
    term: "Mid-Term",
    r: 225,
    angle: 26,
    summary: "Replacing legacy physical merchandise rewards with curated, low-carbon experiences such as private culinary masterclasses, virtual celebrity meetups, and exclusive ecotourism excursions. This shift dramatically reduces packaging waste and complex global shipping logistics while generating deeply memorable life milestones connected directly to the brand. These emotional loyalty moments foster lifelong brand advocacy that traditional physical catalog items simply cannot replicate.",
    country: "Global",
    source_type: "Consumer Survey",
    source_published_date: "2026-06-05T00:00:00Z",
    impact_level: "Medium",
    business_impact: [
      "Reduces physical fulfillment logistics, shipping emissions, and inventory storage overhead.",
      "Provides memorable life experiences that build deep emotional affinity with the brand.",
      "Requires curated partnership contracts with global experience providers and hosts."
    ],
    textAnchor: "start",
    dx: 22,
    dy: 4,
    confidence: "Medium",
    signalsCount: 8,
    trendStatus: "Stable",
    statValue1: "8 partner catalogs",
    statValue2: "$20M venture capital",
    sparklinePath: "M0 12 L10 13 L20 9 L30 11 L40 7",
    sources: [
      {
        id: "er-s1",
        source_name: "Millennial Experience Survey",
        details: "Value perception shift towards non-material rewards and active service portals.",
        category: "Research & Development",
        date: "May 29"
      },
      {
        id: "er-s2",
        source_name: "VIP Virtual Streams",
        details: "Scaled low-latency interactive virtual event systems for point-based entries.",
        category: "Innovation",
        date: "May 12"
      },
      {
        id: "er-s3",
        source_name: "Experia Partners Corp",
        details: "$20M Seed round to build localized digital experience databases.",
        category: "Capital investment",
        date: "Apr 26"
      }
    ]
  },
  {
    id: "superapp-loyalty",
    title: "Super-App Loyalty",
    sector: "Sustainability",
    term: "Long-Term",
    r: 295,
    angle: 8,
    summary: "Consolidating transit fares, local dining rewards, neighborhood volunteering credits, and utility payments into a single, cohesive city-scale digital wallet interface. This expansive ecosystem incentivizes pro-social civic decisions and daily sustainable actions, backed by collaborative public-private funding pools and dynamic municipal grants. The resulting highly utilized lifestyle companion app remains deeply embedded in the consumer's daily logistical routine.",
    country: "East Asia",
    source_type: "Future Foresight",
    source_published_date: "2026-05-11T00:00:00Z",
    impact_level: "High",
    business_impact: [
      "Positions the super-app as a vital daily platform for regional civilian logistics.",
      "Leverages shared public-private micro-grants to fund eco-action rewards.",
      "Demands rigorous security, cryptographic identities, and city-scale service integrations."
    ],
    textAnchor: "start",
    dx: 12,
    dy: 4,
    confidence: "High",
    signalsCount: 14,
    trendStatus: "Trending up",
    statValue1: "14 urban nodes",
    statValue2: "$95M sovereign fund",
    sparklinePath: "M0 16 L10 12 L20 14 L30 8 L40 3",
    sources: [
      {
        id: "sl-s1",
        source_name: "Future Cities Consortium",
        details: "Feasibility of localized points exchange systems across municipal transport lines.",
        category: "Research & Development",
        date: "Jul 01"
      },
      {
        id: "sl-s2",
        source_name: "SuperApp Integrator Core",
        details: "Sovereign decentralized credentials bridging multiple micro-services.",
        category: "Patent",
        date: "Jun 18"
      },
      {
        id: "sl-s3",
        source_name: "Sovereign Smart Cities",
        details: "$95M multi-state smart city infrastructure and unified ledger backer.",
        category: "Capital investment",
        date: "May 29"
      }
    ]
  }
];

const getSnapshotChipClass = (color: string) => {
  switch (color) {
    case "green": return "bg-emerald-50 border border-emerald-200 text-emerald-700";
    case "amber": return "bg-amber-50 border border-amber-200 text-amber-700";
    case "red":   return "bg-rose-50 border border-rose-200 text-rose-700";
    case "blue":  return "bg-blue-50 border border-blue-200 text-blue-700";
    default:      return "bg-zinc-50 border border-zinc-200 text-zinc-600";
  }
};

const getSnapshotIconClass = (color: string) => {
  switch (color) {
    case "green": return "text-emerald-600 bg-emerald-50";
    case "amber": return "text-amber-600 bg-amber-50";
    case "red":   return "text-rose-600 bg-rose-50";
    case "blue":  return "text-blue-600 bg-blue-50";
    default:      return "text-zinc-500 bg-zinc-50";
  }
};

const getNodeRadius = (trend: TrendItem, isSelected: boolean, isHovered: boolean) => {
  const dotSize = trend.dotSize ?? 0;
  let baseRadius = 4;
  if (dotSize > 7) {
    baseRadius = 8.5;
  } else if (dotSize > 4) {
    baseRadius = 6;
  }
  
  if (isSelected) {
    return baseRadius + 2;
  }
  if (isHovered) {
    return baseRadius + 1.2;
  }
  return baseRadius;
};

const getConfidenceTagClass = (confidence: string) => {
  const conf = (confidence || "").toLowerCase();
  if (conf.includes("high")) {
    return "bg-emerald-50 border border-emerald-200 text-emerald-800";
  }
  if (conf.includes("medium")) {
    return "bg-amber-50 border border-amber-200 text-amber-800";
  }
  return "bg-rose-50 border border-rose-200 text-rose-800";
};

const getConfidenceColor = (confidence: string) => {
  const conf = (confidence || "").toLowerCase();
  if (conf.includes("high")) {
    return "#10b981"; // Green for High Confidence
  }
  if (conf.includes("medium")) {
    return "#eab308"; // Yellow for Medium Confidence
  }
  return "#f43f5e"; // Pinkish Red for Low Confidence
};

const getSectorTagClass = (sector: string) => {
  const sec = (sector || "").toLowerCase();
  if (sec.includes("product")) {
    return "bg-cyan-50 border border-cyan-200 text-cyan-800";
  }
  if (sec.includes("tech")) {
    return "bg-violet-50 border border-violet-200 text-violet-800";
  }
  if (sec.includes("consumer")) {
    return "bg-teal-50 border border-teal-200 text-teal-800";
  }
  if (sec.includes("supply")) {
    return "bg-indigo-50 border border-indigo-200 text-indigo-800";
  }
  if (sec.includes("sustain")) {
    return "bg-emerald-50 border border-emerald-200 text-emerald-800";
  }
  return "bg-slate-50 border border-slate-200 text-slate-800";
};

const getTermTagClass = (term: string) => {
  const t = (term || "").toLowerCase();
  if (t.includes("near")) {
    return "bg-indigo-50 border border-indigo-200 text-indigo-800";
  }
  if (t.includes("mid")) {
    return "bg-amber-50 border border-amber-200 text-amber-800";
  }
  return "bg-slate-50 border border-slate-200 text-slate-800";
};

const getCategoryTagClass = (category: string) => {
  const cat = (category || "").toLowerCase();
  if (cat.includes("research")) {
    return "bg-sky-50 border border-sky-200 text-sky-800";
  }
  if (cat.includes("innovation")) {
    return "bg-emerald-50 border border-emerald-200 text-emerald-800";
  }
  if (cat.includes("investment") || cat.includes("capital")) {
    return "bg-[#fffbeb] border border-[#fde68a] text-[#78350f]";
  }
  if (cat.includes("patent")) {
    return "bg-purple-50 border border-purple-200 text-purple-800";
  }
  return "bg-slate-50 border border-slate-200 text-slate-800";
};

const formatTerm = (term: string) => {
  return (term || "").replace("-Term", " term").trim();
};

const SECTOR_ORDER = ["consumer", "technology", "supply chain", "product", "sustainability"];
const SEMI_START = 5;
const SEMI_END = 175;
const TOTAL_SWEEP = SEMI_END - SEMI_START;
const MIN_FLOOR_PCT = 0.08;

function computeSectorRanges(trendsBySector: Record<string, any[]>) {
  const counts = SECTOR_ORDER.map(key => trendsBySector[key]?.length || 0);
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  const floorWidth = TOTAL_SWEEP * MIN_FLOOR_PCT;
  const remaining = TOTAL_SWEEP - floorWidth * SECTOR_ORDER.length;

  const ranges: Record<string, { start: number; end: number }> = {};
  let cursor = SEMI_END;
  SECTOR_ORDER.forEach((key, i) => {
    const width = floorWidth + (counts[i] / total) * remaining;
    ranges[key] = { start: cursor - width, end: cursor };
    cursor -= width;
  });
  return ranges;
}

const getTagStyles = (tagColor: string) => {
  switch (tagColor) {
    case "rose":
      return "bg-[#fff0f0] border border-[#fecaca] text-[#821c1c]";
    case "amber":
      return "bg-[#fffbeb] border border-[#fde68a] text-[#78350f]";
    case "blue":
      return "bg-[#e0f2fe] border border-[#bae6fd] text-[#0369a1]";
    case "emerald": return "bg-emerald-50 border border-emerald-200 text-emerald-800";
    case "violet": return "bg-violet-50 border border-violet-200 text-violet-800";
    case "indigo": return "bg-indigo-50 border border-indigo-200 text-indigo-800";
    case "cyan": return "bg-cyan-50 border border-cyan-200 text-cyan-800";
    case "sky": return "bg-sky-50 border border-sky-200 text-sky-800";
    case "orange": return "bg-orange-50 border border-orange-200 text-orange-800";
    case "purple": return "bg-purple-50 border border-purple-200 text-purple-800";
    case "teal": return "bg-teal-50 border border-teal-200 text-teal-800";
    case "yellow": return "bg-yellow-50 border border-yellow-200 text-yellow-800";
    case "slate": return "bg-slate-50 border border-slate-200 text-slate-800";
    case "red": return "bg-red-50 border border-red-200 text-red-800";
    case "fuchsia": return "bg-fuchsia-50 border border-fuchsia-200 text-fuchsia-800";
    case "lime": return "bg-lime-50 border border-lime-200 text-lime-800";
    default: return "bg-zinc-50 border border-zinc-200 text-zinc-800";
  }
};

export default function ForewardOutlookPane({ 
  onReturn,
  clientId,
  industry,
  userId,
  clientName,
  navigatedItemId,
  onClearNavigatedItem,
  onSwitchToDecisionIntelligence
}: ForewardOutlookPaneProps) {
  const [snapshot, setSnapshot] = useState<any>(null);
  const [snapshotLoading, setSnapshotLoading] = useState(true);
  const [enabledSubmodules, setEnabledSubmodules] = useState<Map<string, string>>(new Map());
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);

  const [resolvedClientName, setResolvedClientName] = useState(clientName || "");
  useEffect(() => {
    if (clientName) {
      setResolvedClientName(clientName);
      return;
    }
    if (!resolvedClientName && clientId) {
      supabase.from("clients").select("company_name").eq("id", clientId).maybeSingle().then(({ data }) => {
        if (data?.company_name) setResolvedClientName(data.company_name);
      });
    }
  }, [clientName, clientId]);
  const displayClientName = resolvedClientName || clientName || "our business";

  const formatSimilarDate = (d?: string) => {
    if (!d) return "";
    try {
      const parsed = new Date(d);
      if (!isNaN(parsed.getTime())) {
        return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      }
      return d;
    } catch {
      return d;
    }
  };

  useEffect(() => {
    async function loadEnabledSubmodules() {
      if (!clientId) return;
      try {
        const { data, error } = await supabase
          .schema("admin")
          .from("client_signals")
          .select(`
            is_enabled,
            signals!inner (
              submodule_id,
              module_id,
              submodules (
                submodule_name
              )
            )
          `)
          .eq("client_id", clientId)
          .eq("is_enabled", true)
          .eq("signals.module_id", FORWARD_OUTLOOK_MODULE_ID);

        if (error) throw error;

        const subMap = new Map<string, string>();
        (data || []).forEach((row: any) => {
          const sig = Array.isArray(row.signals) ? row.signals[0] : row.signals;
          const subId = sig?.submodule_id;
          const subName = sig?.submodules?.submodule_name;
          if (subId && subName) subMap.set(subId, subName);
        });
        setEnabledSubmodules(subMap);
      } catch (err) {
        console.error("Failed to load enabled submodules:", err);
        setEnabledSubmodules(new Map());
      }
    }
    loadEnabledSubmodules();
  }, [clientId]);

  useEffect(() => {
    async function loadSnapshot() {
      if (!clientId) return;
      setSnapshotLoading(true);
      try {
        let res = await fetch(`${API_URL}/daily-snapshot/${clientId}?moduleId=${FORWARD_OUTLOOK_MODULE_ID}`);
        let data = await res.json();
        let snap = (data.snapshots || [])[0];

        if (!snap) {
          res = await fetch(`${API_URL}/daily-snapshot-latest/${clientId}?moduleId=${FORWARD_OUTLOOK_MODULE_ID}`);
          data = await res.json();
          snap = (data.snapshots || [])[0];
        }

        // If multiple snapshots returned, select the one with the latest date / most complete rows
        if (data.snapshots && data.snapshots.length > 1) {
          const sorted = [...data.snapshots].sort((a: any, b: any) => {
            const dateA = new Date(a.snapshot_date || 0).getTime();
            const dateB = new Date(b.snapshot_date || 0).getTime();
            if (dateB !== dateA) return dateB - dateA;
            return (b.rows?.length || 0) - (a.rows?.length || 0);
          });
          snap = sorted[0];
        }

        setSnapshot(snap || null);
        console.log("FO SNAPSHOT ROWS:", snap?.rows?.length, snap?.rows?.map((r: any) => r.label));
      } catch (err) {
        console.error("Failed to load daily snapshot:", err);
        setSnapshot(null);
      } finally {
        setSnapshotLoading(false);
      }
    }
    loadSnapshot();
  }, [clientId]);

  const [trends, setTrends] = useState<TrendItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSignalsLoading, setIsSignalsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("insights");
  const [selectedTrendId, setSelectedTrendId] = useState<string | null>(null);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // When a specific SIGNAL id is navigated to, find its parent trend,
  // select the trend, and remember which signal to focus once the
  // trend's signals are loaded.
  const pendingFocusSignalIdRef = useRef<string | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);

  useEffect(() => {
    if (!navigatedItemId || trends.length === 0) return;

    (async () => {
      try {
        // First check if navigatedItemId is a signal id in trend_membership.
        // A signal can sit in more than one trend (also in candidate trends
        // that are not shown here), so pick the trend that is on this screen.
        const { data } = await supabase
          .from("trend_membership")
          .select("trend_id")
          .eq("signal_id", navigatedItemId);

        const memberTrendIds = (data || []).map((m: any) => m.trend_id);
        let targetTrendId = memberTrendIds.find((id: string) => trends.some(t => t.id === id));
        let isSignal = Boolean(targetTrendId);

        // If not found in membership, check if navigatedItemId is directly a trend id
        if (!targetTrendId) {
          const isTrendId = trends.some(t => t.id === navigatedItemId);
          if (isTrendId) {
            targetTrendId = navigatedItemId;
            isSignal = false;
          }
        }

        if (targetTrendId) {
          if (isSignal) {
            pendingFocusSignalIdRef.current = navigatedItemId;
          } else {
            pendingFocusSignalIdRef.current = null;
          }

          // Clear search filter so the trend is never filtered out
          setSearchQuery("");

          const tr = trends.find(t => t.id === targetTrendId);
          const pub = (tr?.source_published_date || "").split("T")[0];
          if (pub) {
            if (startDateStr && pub < startDateStr) {
              setStartDateStr(pub);
              sessionStorage.setItem("foreward_outlook_start_date", pub);
            }
            if (endDateStr && pub > endDateStr) {
              setEndDateStr(pub);
              sessionStorage.setItem("foreward_outlook_end_date", pub);
            }
          }
          setSelectedTrendId(targetTrendId);
          setFocusTrigger((n) => n + 1);
        }
      } catch (err) {
        console.error("Failed to resolve signal -> trend in FO:", err);
      } finally {
        if (onClearNavigatedItem) onClearNavigatedItem();
      }
    })();
  }, [navigatedItemId, trends]);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [isSourcesExpanded, setIsSourcesExpanded] = useState<boolean>(true);
  const [isReferencesExpanded, setIsReferencesExpanded] = useState<boolean>(false);
  const [selectedSignalId, setSelectedSignalId] = useState<string | null>(null);
const [sectorRanges, setSectorRanges] = useState<Record<string, { start: number, end: number }>>({
  "consumer": { start: 144, end: 175 },
  "technology": { start: 108, end: 144 },
  "supply chain": { start: 72, end: 108 },
  "product": { start: 36, end: 72 },
  "sustainability": { start: 5, end: 36 }
});

  useEffect(() => {
    async function fetchTrends() {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from("trend_snapshots_latest")
          .select("*, trend_clusters(confidence_score)")
          .eq("module_id", FORWARD_OUTLOOK_MODULE_ID)
          .eq("client_id", clientId);

        if (error) throw error;

        if (data && data.length > 0) {
          console.log("Trend item keys:", Object.keys(data[0]));

          // Fetch all trend memberships to count signals per trend correctly on initial load
          const { data: membershipData } = await supabase
            .from("trend_membership")
            .select("trend_id, signal_id, joined_at");

          const signalCountMap: Record<string, number> = {};
          const newInLastWeekMap: Record<string, number> = {};
          const oneWeekAgo = new Date();
          oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

          membershipData?.forEach(m => {
            signalCountMap[m.trend_id] = (signalCountMap[m.trend_id] || 0) + 1;
            if (m.joined_at && new Date(m.joined_at) >= oneWeekAgo) {
              newInLastWeekMap[m.trend_id] = (newInLastWeekMap[m.trend_id] || 0) + 1;
            }
          });

          // Group trends by sector to distribute them within their respective segments
          const trendsBySector: Record<string, any[]> = {};
          data.forEach(item => {
            const sector = (item.sector || "Consumer").toLowerCase();
            if (!trendsBySector[sector]) trendsBySector[sector] = [];
            trendsBySector[sector].push(item);
          });

          const computedRanges = computeSectorRanges(trendsBySector);
          console.log("Sector angle ranges (degrees):", computedRanges);
          console.log("Trend counts per sector:", Object.fromEntries(SECTOR_ORDER.map(k => [k, trendsBySector[k]?.length || 0])));
          setSectorRanges(computedRanges);

          const mappedTrends: TrendItem[] = [];
          
          Object.entries(trendsBySector).forEach(([sectorKey, sectorTrends]) => {
            const range = computedRanges[sectorKey] || computedRanges["consumer"];
            const segmentWidth = range.end - range.start;
            
            sectorTrends.forEach((item, index) => {
              // Calculate angle within the sector's wedge
              // Use a small buffer to avoid items being right on the divider lines
              const step = segmentWidth / (sectorTrends.length + 1);
              const angle = range.start + step * (index + 1);
              
              let r = 135; // default near
              if (item.ring === "mid_term") r = 215;
              if (item.ring === "long_term") r = 295;

              const confScore = (Array.isArray(item.trend_clusters) ? item.trend_clusters[0]?.confidence_score : item.trend_clusters?.confidence_score) ?? item.confidence_score ?? 0;
              const actualCount = signalCountMap[item.trend_id] ?? item.dot_size ?? 0;
              const newWeekCount = newInLastWeekMap[item.trend_id] ?? 0;

              mappedTrends.push({
                id: item.trend_id,
                title: item.name,
                sector: item.sector || "Consumer",
                term: (item.ring === "near_term" ? "Near-Term" : item.ring === "mid_term" ? "Mid-Term" : "Long-Term") as any,
                r,
                angle,
                summary: item.write_up?.summary || "",
                country: item.country || "",
                source_type: item.source_type || "Market Intelligence",
                source_published_date: item.last_updated_at || item.created_at,
                impact_level: item.write_up?.impact || "Medium",
                business_impact: item.write_up?.business_impact || [],
                textAnchor: angle > 90 ? "end" : angle < 90 ? "start" : "middle",
                dx: angle > 100 ? -22 : angle < 80 ? 22 : 0,
                dy: angle > 80 && angle < 100 ? -15 : 4,
                confidence: confScore > 7 ? "High" : confScore > 4 ? "Medium" : "Low",
                signalsCount: actualCount,
                dotSize: item.dot_size || 0,
                trendStatus: "Stable",
                statValue1: "",
                statValue2: "",
                sparklinePath: "M0 14 L10 15 L20 11 L30 12 L40 8",
                sources: [],
                newInLastWeek: newWeekCount,
                similar_trends: item.similar_trends || [] // We'll store this for later use
              } as any);
            });
          });

          setTrends(mappedTrends);
        } else {
          setTrends([]);
        }
      } catch (err) {
        console.error("Error fetching trends:", err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchTrends();
  }, [clientId]);

  useEffect(() => {
    if (!selectedTrendId) return;

    async function fetchSignals() {
      setIsSignalsLoading(true);
      try {
        const { data: membershipData, error: membershipError } = await supabase
          .from("trend_membership")
          .select("signal_id, joined_at")
          .eq("trend_id", selectedTrendId);

        if (membershipError) throw membershipError;

        if (membershipData && membershipData.length > 0) {
          const signalIds = membershipData.map(m => m.signal_id);

          const oneWeekAgo = new Date();
          oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
          const newInLastWeek = membershipData.filter(
            m => m.joined_at && new Date(m.joined_at) >= oneWeekAgo
          ).length;

          // A trend with many signals made one very long web address
          // ("id=in.(...)" with every id), which the database server refused
          // (the browser showed it as a CORS error, and the trend opened
          // with "Signals (0)"). The ids are read in small groups instead.
          const SIGNAL_IDS_PER_READ = 80;
          const groups: string[][] = [];
          for (let k = 0; k < signalIds.length; k += SIGNAL_IDS_PER_READ) groups.push(signalIds.slice(k, k + SIGNAL_IDS_PER_READ));
          const parts = await Promise.all(groups.map((ids) => supabase.from("trend_signals").select("*").in("id", ids)));
          const failed = parts.find((r) => r.error);
          if (failed && failed.error) throw failed.error;
          const signalsData = parts.flatMap((r) => r.data || []);

          if (signalsData) {
            const mappedSignals: SourceItem[] = signalsData.map(s => ({
              id: s.id,
              source_name: s.signal_title || "Signal",
              details: s.summary || "",
              category: s.signal_type as any || "Innovation",
              date: s.source_published_date ? new Date(s.source_published_date).toLocaleDateString("en-US", { month: "short", day: "2-digit" }) : "",
              organization: s.organization,
              source_url: s.source_article_url
            }));

            setTrends(prev => prev.map(t => 
              t.id === selectedTrendId 
                ? { ...t, sources: mappedSignals, signalsCount: mappedSignals.length, newInLastWeek } 
                : t
            ));
            console.log("[FO fetchSignals] setTrends called with", mappedSignals.length, "signals for trend", selectedTrendId);
          }
        } else {
          setTrends(prev => prev.map(t => 
            t.id === selectedTrendId 
              ? { ...t, sources: [], signalsCount: 0 } 
              : t
          ));
        }
      } catch (err) {
        console.error("Error fetching signals:", err);
      } finally {
        setIsSignalsLoading(false);
      }
    }

    fetchSignals();
  }, [selectedTrendId]);
  
  useEffect(() => {
    console.log("[FO focus] effect fired", {
      selectedTrendId,
      pendingRef: pendingFocusSignalIdRef.current,
      trend: trends.find(t => t.id === selectedTrendId)?.title,
      sourcesLen: trends.find(t => t.id === selectedTrendId)?.sources.length
    });
    setIsSourcesExpanded(true);
    setIsReferencesExpanded(false);
    const trend = trends.find(t => t.id === selectedTrendId);
    if (!trend || !trend.sources || trend.sources.length === 0) {
      setSelectedSignalId(null);
      return;
    }

    // If we're navigating to a specific signal, honor it once the
    // trend's signals are actually loaded.
    if (pendingFocusSignalIdRef.current) {
      const target = trend.sources.find((s: any) => s.id === pendingFocusSignalIdRef.current);
      if (target) {
        setSelectedSignalId(target.id);
        const focusId = target.id;
        const targetIndex = trend.sources.findIndex((s: any) => s.id === target.id);
        pendingFocusSignalIdRef.current = null;

        const scrollAndHighlight = () => {
          const el = document.getElementById(`outlook-signal-card-${focusId}`) ||
                     document.getElementById(`outlook-signal-card-${targetIndex}`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            el.classList.add("ring-2", "ring-[#2d39d2]", "ring-offset-2");
            setTimeout(() => {
              el.classList.remove("ring-2", "ring-[#2d39d2]", "ring-offset-2");
            }, 2500);
            return true;
          }
          return false;
        };

        requestAnimationFrame(() => {
          if (!scrollAndHighlight()) {
            setTimeout(scrollAndHighlight, 120);
          }
          setTimeout(scrollAndHighlight, 350);
        });
        return;
      }
    }

    // Default behavior: first signal.
    setSelectedSignalId(trend.sources[0].id);
  }, [selectedTrendId, trends, focusTrigger]);
  
  // Date states (retained for identical design/functionality)
  const [startDateStr, setStartDateStr] = useState(() => sessionStorage.getItem("foreward_outlook_start_date") || "");
  const [endDateStr, setEndDateStr] = useState(() => sessionStorage.getItem("foreward_outlook_end_date") || "");
  const [defaultStartDate, setDefaultStartDate] = useState("");
  const [defaultEndDate, setDefaultEndDate] = useState("");
  const [isEditingDates, setIsEditingDates] = useState(false);

  // Chatbot states
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Similar Prospects states
  const [similarFutureProspects, setSimilarFutureProspects] = useState<{ id: string; open_id: string; title: string; date?: string; score?: number }[]>([]);
  const [isFetchingSimilar, setIsFetchingSimilar] = useState(false);
  const [cardQuestions, setCardQuestions] = useState<string[]>([]);

  useEffect(() => {
    if (!selectedTrendId) {
      setSimilarFutureProspects([]);
      setCardQuestions([]);
      return;
    }
    
    setCardQuestions([]);
    let cancelled = false;
    async function fetchSimilar() {
      setIsFetchingSimilar(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;
        const res = await fetch(`${API_URL}/similar-items/outlook/${encodeURIComponent(selectedTrendId)}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) {
          if (!cancelled) setSimilarFutureProspects([]);
          return;
        }
        const data = await res.json();
        if (!cancelled) {
          if (data && Array.isArray(data.similar)) {
            setSimilarFutureProspects(data.similar);
          } else {
            setSimilarFutureProspects([]);
          }
        }
      } catch (err) {
        console.warn("Unable to fetch similar future prospects:", err);
        if (!cancelled) setSimilarFutureProspects([]);
      } finally {
        if (!cancelled) setIsFetchingSimilar(false);
      }
    }

    async function fetchQuestions() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;
        const res = await fetch(`${API_URL}/card-questions/outlook/${encodeURIComponent(selectedTrendId)}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) {
          if (!cancelled) setCardQuestions([]);
          return;
        }
        const data = await res.json();
        if (!cancelled) {
          if (data && Array.isArray(data.questions)) {
            setCardQuestions(data.questions);
          } else {
            setCardQuestions([]);
          }
        }
      } catch (err) {
        console.warn("Error fetching card questions:", err);
        if (!cancelled) setCardQuestions([]);
      }
    }

    fetchSimilar();
    fetchQuestions();
    return () => {
      cancelled = true;
    };
  }, [selectedTrendId]);

  const handleOpenSimilar = (openId: string) => {
    if (!openId) return;
    const inFiltered = filteredTrends.some(t => t.id === openId);
    if (!inFiltered) {
      setSearchQuery("");
      setStartDateStr(defaultStartDate);
      setEndDateStr(defaultEndDate);
      sessionStorage.removeItem("foreward_outlook_start_date");
      sessionStorage.removeItem("foreward_outlook_end_date");
    }
    setSelectedTrendId(openId);
    setActiveTab("insights");
  };

  // Bookmarks states (Supabase backed)
  const [isBookmarked, setIsBookmarked] = useState<Record<string, boolean>>({});
  const [hiddenIds, setHiddenIds] = useState<Record<string, boolean>>({});
  const [lastHiddenTrend, setLastHiddenTrend] = useState<TrendItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string, isHideAction = false) => {
    if (!isHideAction) setLastHiddenTrend(null);
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => {
        if (prev === msg) {
          setLastHiddenTrend(null);
          return null;
        }
        return prev;
      });
    }, 3000);
  };

  const fetchBookmarks = async () => {
    if (!clientId || !userId) return;
    try {
      const { data, error } = await supabase
        .from("bookmarks")
        .select("trend_cluster_id")
        .eq("client_id", clientId)
        .eq("user_id", userId);

      if (error) throw error;
      
      const ids: Record<string, boolean> = {};
      data.forEach(b => {
        if (b.trend_cluster_id) ids[b.trend_cluster_id] = true;
      });
      setIsBookmarked(ids);
    } catch (err) {
      console.error("Error fetching bookmarks:", err);
    }
  };

  const fetchHiddenArticles = async () => {
    if (!clientId || !userId) return;
    try {
      const { data, error } = await supabase
        .from("hidden_articles")
        .select("trend_cluster_id")
        .eq("client_id", clientId)
        .eq("user_id", userId);

      if (error) throw error;

      const ids: Record<string, boolean> = {};
      data.forEach(h => {
        if (h.trend_cluster_id) ids[h.trend_cluster_id] = true;
      });
      setHiddenIds(ids);
    } catch (err) {
      console.error("Error fetching hidden articles:", err);
    }
  };

  useEffect(() => {
    fetchBookmarks();
    fetchHiddenArticles();

    // Listen for bookmark updates from other components
    const handleUpdate = () => {
      fetchBookmarks();
    };
    window.addEventListener("bookmarks-updated", handleUpdate);

    // Debug schema
    async function checkSchema() {
      const { data, error } = await supabase.from("bookmarks").select("*").limit(1);
      console.log("Bookmarks schema check:", { data, error });
    }
    checkSchema();

    return () => window.removeEventListener("bookmarks-updated", handleUpdate);
  }, [clientId, userId]);

  // Load fallback dates matching Policy & Risk Monitor defaults
  useEffect(() => {
    const today = new Date();
    
    const formatDate = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    let minStr = "";
    if (trends && trends.length > 0) {
      const earliest = trends.reduce((min, t) => {
        const effectiveDate = t.source_published_date || t.created_at;
        if (!effectiveDate) return min;
        const d = new Date(effectiveDate);
        if (isNaN(d.getTime())) return min;
        return d < min ? d : min;
      }, new Date());
      minStr = formatDate(earliest);
    } else {
      const past = new Date();
      past.setFullYear(today.getFullYear() - 5); // 5 years back fallback
      minStr = formatDate(past);
    }
    
    const maxStr = formatDate(today);
    
    setDefaultStartDate(minStr);
    setDefaultEndDate(maxStr);

    // Only set initial state if not already in sessionStorage
    if (!sessionStorage.getItem("foreward_outlook_start_date")) {
      setStartDateStr(minStr);
    }
    if (!sessionStorage.getItem("foreward_outlook_end_date")) {
      setEndDateStr(maxStr);
    }
  }, [trends]);

  const todayStr = useMemo(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }, []);

  const formattedDateRange = useMemo(() => {
    if (!startDateStr || !endDateStr) return "Loading...";
    const formatDate = (dateStr: string) => {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const utcDate = new Date(d.getTime() + d.getTimezoneOffset() * 60000);
      return utcDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    };
    return `${formatDate(startDateStr)} – ${formatDate(endDateStr)}`;
  }, [startDateStr, endDateStr]);

  const hasActiveFilters = searchQuery !== "" || startDateStr !== defaultStartDate || endDateStr !== defaultEndDate;

  const [activeThemeFilter, setActiveThemeFilter] = useState<string>("All Themes");

  // Selected Trend Item
  const baseTrends = useMemo(() => {
    return trends.length > 0 ? trends : RADAR_TRENDS;
  }, [trends]);

  const availableThemes = useMemo(() => {
    const dynamicSectors = Array.from(new Set(baseTrends.map(t => t.sector).filter(Boolean)));
    const preferredOrder = ["Consumer", "Technology", "Supply chain", "Product", "Sustainability"];
    const ordered = preferredOrder.filter(sec => dynamicSectors.includes(sec as any));
    dynamicSectors.forEach(sec => {
      if (!ordered.includes(sec)) ordered.push(sec);
    });
    return ["All Themes", ...(ordered.length > 0 ? ordered : preferredOrder)];
  }, [baseTrends]);

  const filteredTrends = useMemo(() => {
    return baseTrends.filter(t => {
      if (hiddenIds[t.id]) return false;
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase().trim();
        const words = q.split(/\s+/).filter(Boolean);
        const textToSearch = [
          t.title,
          t.summary,
          t.sector,
          t.term,
          ...(Array.isArray(t.business_impact) ? t.business_impact : []),
          ...(Array.isArray(t.sources) ? t.sources.map(s => `${s?.source_name || ""} ${s?.details || ""}`) : [])
        ].filter(Boolean).join(" ").toLowerCase();

        const matchPhrase = textToSearch.includes(q);
        const matchAllWords = words.length > 0 && words.every(w => textToSearch.includes(w));
        if (!matchPhrase && !matchAllWords) return false;
      }
      if (startDateStr && endDateStr && t.source_published_date) {
        const dateStr = t.source_published_date.split('T')[0];
        return dateStr >= startDateStr && dateStr <= endDateStr;
      }
      return true;
    });
  }, [baseTrends, hiddenIds, startDateStr, endDateStr, searchQuery]);

  const selectedTrend = useMemo(() => {
    if (!selectedTrendId) return null;
    return baseTrends.find(t => t.id === selectedTrendId) || null;
  }, [selectedTrendId, baseTrends]);

  useEffect(() => {
    if (selectedTrendId) {
      const existsInBase = baseTrends.some(t => t.id === selectedTrendId);
      if (!existsInBase) {
        setSelectedTrendId(null);
      }
    }
  }, [baseTrends, selectedTrendId]);

  // SVG Radar Coordinates Calculation helper
  const cx = 400;
  const cy = 350;
  const getCoords = (r: number, angle: number) => {
    const rad = (angle * Math.PI) / 180;
    const x = cx + r * Math.cos(rad);
    const y = cy - r * Math.sin(rad);
    return { x, y };
  };

  // Handle chat submission
  const handleChatSend = async (text: string) => {
    if (!text.trim() || chatLoading || !selectedTrend) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(36).substring(2),
      role: "user",
      text,
      timestamp: new Date()
    };

    setChatHistory(prev => [...prev, userMsg]);
    setChatInput("");
    setChatLoading(true);

    try {
      const response = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: text,
          clientId: clientId,
          industry: industry,
          moduleId: FORWARD_OUTLOOK_MODULE_ID
        })
      });

      if (!response.ok) throw new Error("Pipeline API failure");

      const data = await response.json();
      
      const assistantMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2),
        role: "model",
        text: data.answer || "I've analyzed that trend and generated custom strategic guidance.",
        sources: data.sources || [],
        timestamp: new Date()
      };

      setChatHistory(prev => [...prev, assistantMsg]);
    } catch (err) {
      console.error("Chat API error:", err);
      // Fallback response
      setTimeout(() => {
        const assistantMsg: ChatMessage = {
          id: Math.random().toString(36).substring(2),
          role: "model",
          text: `Based on an analysis of **${selectedTrend?.title || "the selected trend"}** within the **${selectedTrend?.sector || "its"}** space: this development directly affects Near-Term loyalty frameworks. We recommend allocating up to 12% of the tactical innovation budget to evaluate API-first pilot capabilities. Let me know if you would like to run additional scenario models.`,
          timestamp: new Date()
        };
        setChatHistory(prev => [...prev, assistantMsg]);
        setChatLoading(false);
      }, 800);
      return;
    } finally {
      setChatLoading(false);
    }
  };

  // Scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, chatLoading]);

  // Render unified impact indicator
  const renderImpactBars = (impact: string) => {
    const barCount = 4;
    let filledCount = 2;
    let barColor = "bg-yellow-400";

    const normalizedImp = (impact || "").toLowerCase();

    if (normalizedImp === "critical" || normalizedImp === "high") {
      filledCount = 4;
      barColor = normalizedImp === "critical" ? "bg-red-600" : "bg-orange-500";
    } else if (normalizedImp === "medium") {
      filledCount = 2;
      barColor = "bg-yellow-400";
    } else if (normalizedImp === "low") {
      filledCount = 1;
      barColor = "bg-emerald-400";
    } else {
      filledCount = 0;
      barColor = "bg-zinc-200";
    }

    return (
      <div className="flex items-center gap-1">
        {Array.from({ length: barCount }).map((_, i) => (
          <div
            key={i}
            className={`w-3.5 h-1.5 rounded-[1.5px] transition-all ${
              i < filledCount ? barColor : "bg-zinc-200"
            }`}
          />
        ))}
      </div>
    );
  };

  const formattedPublishDate = useMemo(() => {
    if (!selectedTrend) return "";
    const d = new Date(selectedTrend.source_published_date);
    if (isNaN(d.getTime())) return "N/A";
    return d.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    });
  }, [selectedTrend]);

  const sortedSources = useMemo(() => {
    if (!selectedTrend || !selectedTrend.sources) return [];
    return [...selectedTrend.sources].sort((a: any, b: any) => {
      const dateA = new Date(a.date || a.source_published_date || 0).getTime();
      const dateB = new Date(b.date || b.source_published_date || 0).getTime();
      if (!isNaN(dateA) && !isNaN(dateB) && dateA !== dateB) {
        return dateB - dateA; // latest first (descending)
      }
      return 0;
    });
  }, [selectedTrend]);

  return (
    <div id="outlook-dashboard" className="flex-1 h-full flex bg-white divide-x divide-zinc-200 overflow-hidden">
      
      {/* LEFT COLUMN: Radar and Left Pane Workspace */}
      <div id="outlook-column" className="h-full flex flex-col bg-white flex-shrink-0 animate-fade-in w-full max-w-[1178px] mx-auto flex-1 border-x border-zinc-200">
        
        {/* Header section */}
        <div id="outlook-header" className="h-[53px] px-4 border-b border-zinc-100 flex items-center justify-between flex-shrink-0 bg-white">
          <div className="flex items-center gap-4">
            <h2 
              id="outlook-heading-title" 
              style={{ fontFamily: "'Source Serif 4', Georgia, Cambria, 'Times New Roman', Times, serif" }}
              className="text-[19px] font-semibold tracking-tight text-zinc-900 select-none font-serif-source"
            >
              Forward Outlook
            </h2>
          </div>
          <div className="flex flex-col items-end">
            <button 
              type="button"
              onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
              className={`p-1.5 rounded-[6px] border transition-colors cursor-pointer flex items-center justify-center relative ${
                isFilterPanelOpen 
                  ? "bg-zinc-900 text-white border-zinc-900" 
                  : "bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100"
              }`}
              title="Toggle filters"
            >
              <Filter className="w-[13px] h-[13px]" />
              {hasActiveFilters && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-indigo-600 rounded-full"></span>
              )}
            </button>
            {hasActiveFilters && !isFilterPanelOpen && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStartDateStr(defaultStartDate);
                  setEndDateStr(defaultEndDate);
                  setActiveThemeFilter("All Themes");
                  sessionStorage.removeItem("foreward_outlook_start_date");
                  sessionStorage.removeItem("foreward_outlook_end_date");
                }}
                className="text-[9.5px] text-zinc-500 hover:text-zinc-900 underline mt-0.5 cursor-pointer whitespace-nowrap"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Filter Panel */}
        {isFilterPanelOpen && (
          <div className="px-4 py-3 bg-zinc-50/90 border-b border-zinc-100 flex flex-col gap-3 animate-in fade-in duration-200 flex-shrink-0">
            {hasActiveFilters && (
              <div className="flex items-center justify-between pb-1 border-b border-zinc-200/60">
                <span className="text-[10px] text-zinc-500 font-medium">Active filters applied</span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setStartDateStr(defaultStartDate);
                    setEndDateStr(defaultEndDate);
                    setActiveThemeFilter("All Themes");
                    sessionStorage.removeItem("foreward_outlook_start_date");
                    sessionStorage.removeItem("foreward_outlook_end_date");
                  }}
                  className="text-[10px] text-zinc-600 hover:text-zinc-900 font-medium underline cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            )}
            {/* Search Area */}
            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-[6px] border border-zinc-200">
              <Search className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
              <input
                type="text"
                placeholder="Search Forward Outlook..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs bg-transparent text-zinc-800 outline-none placeholder:text-zinc-400"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery("")}
                  className="text-zinc-400 hover:text-zinc-600 text-xs cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Date Filters */}
              {isEditingDates ? (
                <div className="flex items-center gap-1 text-[10px]">
                  <input 
                    type="date" 
                    value={startDateStr} 
                    max={todayStr}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        setStartDateStr(defaultStartDate);
                      } else if (val > todayStr) {
                        setStartDateStr(todayStr);
                      } else {
                        setStartDateStr(val);
                      }
                    }}
                    className="text-[10px] border border-zinc-200 bg-white rounded-[3px] px-1.5 py-0.5 text-zinc-700 outline-none focus:border-zinc-300"
                  />
                  <span className="text-zinc-400 text-[10px]">-</span>
                  <input 
                    type="date" 
                    value={endDateStr} 
                    max={todayStr}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        setEndDateStr(defaultEndDate);
                      } else if (val > todayStr) {
                        setEndDateStr(todayStr);
                      } else {
                        setEndDateStr(val);
                      }
                    }}
                    className="text-[10px] border border-zinc-200 bg-white rounded-[3px] px-1.5 py-0.5 text-zinc-700 outline-none focus:border-zinc-300"
                  />
                  <button 
                    onClick={() => {
                      const finalStart = startDateStr || defaultStartDate;
                      const finalEnd = endDateStr || defaultEndDate;
                      if (!startDateStr) setStartDateStr(defaultStartDate);
                      if (!endDateStr) setEndDateStr(defaultEndDate);
                      sessionStorage.setItem("foreward_outlook_start_date", finalStart);
                      sessionStorage.setItem("foreward_outlook_end_date", finalEnd);
                      setIsEditingDates(false);
                    }}
                    className="p-1 bg-[#18181b] hover:bg-black text-white rounded transition-colors"
                    title="Confirm changes"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div 
                  onClick={() => setIsEditingDates(true)}
                  className="flex items-center gap-1.5 cursor-pointer hover:bg-zinc-200/50 px-2 py-1 rounded transition-colors"
                  title="Click to edit date range"
                >
                  <span className="text-[11px] text-zinc-500 font-medium select-none">
                    {formattedDateRange}
                  </span>
                  <Pencil className="w-3 h-3 text-zinc-400 select-none" />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Category Filter Tags */}
        <div className="px-4 pt-2 pb-2 border-b border-zinc-100 bg-white flex-shrink-0 z-10 flex flex-col gap-1.5">
          <div className="overflow-x-auto max-w-full pb-0.5 scrollbar-none">
            <div className="inline-flex items-center p-0.5 bg-zinc-100 rounded-[8px] border border-zinc-200">
              {availableThemes.map((tab) => {
                const isSelected = activeThemeFilter === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveThemeFilter(tab)}
                    className={`px-4 py-1.5 text-[12px] font-medium rounded-[6px] whitespace-nowrap transition-all cursor-pointer ${ 
                      isSelected 
                        ? "bg-white text-zinc-900 shadow-sm font-semibold" 
                        : "text-zinc-500 hover:text-zinc-800"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Outer Workspace containing Only the Radar Chart on the left */}
        <div className={`relative flex-1 overflow-y-auto p-4 flex flex-col gap-2 bg-[#fafafa]/50 transition-all duration-300 ${selectedTrend ? "blur-sm" : ""}`}>
          {selectedTrend && (
            <div
              className="absolute inset-0 z-50 bg-transparent cursor-pointer"
              onClick={() => setSelectedTrendId(null)}
            />
          )}
          
          {/* New Bubble Map representation on top */}
          <BubbleMapSection 
            trends={filteredTrends} 
            onSelectTrend={(t) => { setSelectedTrendId(t.id); }} 
            selectedTrendId={selectedTrendId} 
            searchQuery={searchQuery}
            activeSectorFilter={activeThemeFilter === "All Themes" ? null : activeThemeFilter}
          />



        </div>
      </div>

      {/* RIGHT COLUMN: Outlook details view (Pane 2 - 40% width) */}
      {selectedTrend && (
        <div id="outlook-content-pane" className="absolute top-0 right-0 w-[40%] h-full flex flex-col bg-white overflow-hidden shadow-2xl z-[100] animate-in slide-in-from-right duration-300">
          <div id="content-tabbar" className="px-5 border-b border-zinc-100 flex flex-col pt-1 pb-1 select-text flex-shrink-0 animate-fade-in">
            <div className="hidden items-center gap-4 h-9">
              <button
                onClick={() => setActiveTab("insights")}
                className={`flex items-center gap-1.5 text-xs h-full px-1 border-b-2 transition-colors duration-150 ${
                  activeTab === "insights"
                    ? "border-[#2d39d2] text-zinc-900 font-semibold"
                    : "border-transparent text-zinc-500 hover:text-zinc-800"
                }`}
              >
                <span>≡ Insights</span>
              </button>
              <button
                onClick={() => setActiveTab("ask_marketgenie")}
                className={`flex items-center gap-1.5 text-xs h-full px-1 border-b-2 transition-colors duration-150 ${
                  activeTab === "ask_marketgenie"
                    ? "border-[#2d39d2] text-zinc-900 font-semibold"
                    : "border-transparent text-zinc-500 hover:text-zinc-800"
                }`}
              >
                <span>Sparkles Ask MarketGenie</span>
              </button>
              <button
                onClick={() => setActiveTab("bookmarks")}
                className={`flex items-center gap-1.5 text-xs h-full px-1 border-b-2 transition-colors duration-150 ${
                  activeTab === "bookmarks"
                    ? "border-[#2d39d2] text-zinc-900 font-semibold"
                    : "border-transparent text-zinc-500 hover:text-zinc-800"
                }`}
              >
                <Bookmark className={`w-3 h-3 ${Object.keys(isBookmarked).length > 0 ? "text-violet-600 fill-violet-600" : "text-current opacity-70"}`} />
                <span>Bookmark ({Object.keys(isBookmarked).length})</span>
              </button>
            </div>
            <button
              onClick={() => setSelectedTrendId(null)}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer self-end"
              title="Close details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

        {/* Dynamic switcher content */}
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-[#fafafa]/30">
            <Loader2 className="w-6 h-6 text-zinc-400 animate-spin mb-3" />
            <p className="text-zinc-500 text-[12px]">Synchronizing live horizon analysis...</p>
          </div>
        ) : activeTab === "insights" && selectedTrend ? (
          <div key={selectedTrend.id} className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col gap-5 animate-fade-in bg-[#fafafa]/30 select-text">
            
            {/* Category, Actions and Title */}
            <div className="flex flex-col gap-2">
              <h1 className="text-xl sm:text-[22px] font-semibold leading-tight tracking-tight text-[#111827] font-sans">
                {selectedTrend.title}
                
                {/* Small graph with hover tooltip - integrated inline to avoid alignment shift */}
                <span className="relative group inline-flex items-center select-none cursor-pointer ml-2">
                  {/* Tiny sparkline SVG - borderless and smaller */}
                  <span className="flex items-center justify-center h-4 w-6 select-none">
                    <svg className="w-5.5 h-2" viewBox="0 0 40 20">
                      <path 
                        d={selectedTrend.sparklinePath} 
                        fill="none" 
                        stroke={getConfidenceColor(selectedTrend.confidence)} 
                        strokeWidth="3.6" 
                        strokeLinecap="round" 
                      />
                    </svg>
                  </span>

                  {/* Hover box (the confidence and signals card) */}
                  <span className="absolute top-full left-0 mt-1.5 hidden group-hover:flex flex-col gap-0.5 bg-white border border-[#031d24] rounded-[5px] py-1 px-2.5 shadow-lg z-50 min-w-[185px]">
                    <span className="font-bold text-zinc-900 text-[11px] font-sans leading-none whitespace-nowrap">
                      {selectedTrend.confidence} Confidence
                    </span>
                    <span className="flex items-center gap-1.5 text-[9.5px] text-zinc-500 font-sans leading-none mt-1 whitespace-nowrap">
                      <span className="text-zinc-900 font-semibold">
                        {selectedTrend.signalsCount} signals
                      </span>
                      {/* Brand sparkline SVG matching confidence color */}
                      <span className="flex items-center shrink-0">
                        <svg className="w-8 h-3" viewBox="0 0 40 20">
                          <path 
                            d={selectedTrend.sparklinePath} 
                            fill="none" 
                            stroke={getConfidenceColor(selectedTrend.confidence)} 
                            strokeWidth="3.2" 
                            strokeLinecap="round" 
                          />
                        </svg>
                      </span>
                      <span className="text-zinc-500">
                        +{selectedTrend.newInLastWeek ?? 0} in last week
                      </span>
                    </span>
                  </span>
                </span>
              </h1>

              <div className="flex items-center justify-between gap-4 mt-1 select-text">
                <span className={`rounded-[3px] py-0.5 px-2 text-[9px] font-semibold tracking-tight inline-block font-sans border leading-none ${getTermTagClass(selectedTrend.term)}`}>
                  Impact Horizon: {formatTerm(selectedTrend.term)}
                </span>

                  <div className="flex items-center gap-1.5 shrink-0 select-none">
                    <div className="relative group/btn flex items-center justify-center">
                      <button
                        id="bookmark-doc-button"
                        onClick={() => setIsNoteModalOpen(true)}
                        className={`w-[22px] h-[22px] border rounded-[4px] flex items-center justify-center transition-colors duration-150 ${
                          isBookmarked[selectedTrend.id]
                            ? "bg-amber-50/60 border-amber-200/80 text-amber-500 hover:bg-amber-100/35"
                            : "bg-[#fafafa] border-zinc-200 text-zinc-400 hover:text-zinc-650 hover:bg-zinc-100/50"
                        }`}
                      >
                        <Bookmark className={`w-3 h-3 ${isBookmarked[selectedTrend.id] ? "text-amber-500 fill-amber-500" : ""}`} />
                      </button>
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/btn:flex items-center bg-zinc-900 border border-zinc-800 text-white text-[10.5px] font-sans font-normal px-2 py-0.5 rounded shadow-md whitespace-nowrap z-50 pointer-events-none">
                        Notes & Bookmarks
                      </div>
                    </div>

                    <div className="relative group/btn flex items-center justify-center">
                      <button
                        id="not-interested-button"
                        onClick={async () => {
                          if (!selectedTrend || !clientId || !userId) return;
                          try {
                            const { error } = await supabase
                              .from("hidden_articles")
                              .insert([
                                {
                                  client_id: clientId,
                                  user_id: userId,
                                  trend_cluster_id: selectedTrend.id
                                }
                              ]);
                            if (error) throw error;

                            setHiddenIds(prev => ({ ...prev, [selectedTrend.id]: true }));
                            setLastHiddenTrend(selectedTrend);
                            triggerToast(`Hidden: ${selectedTrend.title}`, true);
                          } catch (err: any) {
                            console.error("Error hiding article:", err);
                            triggerToast(`Failed to hide article: ${err.message || "Unknown error"}`);
                          }
                        }}
                        className="w-[22px] h-[22px] bg-[#fafafa] border border-zinc-200 text-zinc-400 hover:text-red-500 hover:bg-red-50/50 rounded-[4px] flex items-center justify-center transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/btn:flex items-center bg-zinc-900 border border-zinc-800 text-white text-[10.5px] font-sans font-normal px-2 py-0.5 rounded shadow-md whitespace-nowrap z-50 pointer-events-none">
                        Not Relevant
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Meta values and Impact bar row inside a thin border box */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border border-zinc-200 rounded-[6px] p-4 bg-zinc-50/30 select-text">
                <div className="flex flex-col gap-1 text-[12.5px] text-zinc-600">
                  <div>
                    <span className="font-semibold text-zinc-800 font-sans">Last Updated Date:</span>{" "}
                    <span className="text-zinc-600 font-sans">{formattedPublishDate}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-zinc-800 font-sans">Category:</span>{" "}
                    <span className="text-zinc-600 font-sans">{selectedTrend.sector}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 min-w-[100px] select-none">
                  <span className="text-[9px] font-bold tracking-widest text-zinc-500 font-sans">IMPACT</span>
                  {renderImpactBars(selectedTrend.impact_level)}
                  <span className="text-[12.5px] font-bold text-zinc-700 tracking-tight font-sans">
                    {selectedTrend.impact_level}
                  </span>
                </div>
              </div>

              {/* Document Narrative */}
              <div className="flex flex-col gap-4 text-[13px] leading-relaxed text-zinc-600 font-sans select-text">
                <p className="font-[350] text-zinc-800 leading-relaxed" style={{ fontWeight: 350 }}>{selectedTrend.summary}</p>
                
                <div className="flex items-start gap-1.5 select-none text-[11px] text-zinc-600 mt-1">
                  <span className="font-normal text-zinc-600 mt-[3px]">Reference:</span>
                  <div className="flex flex-wrap items-center gap-1">
                    {(isReferencesExpanded ? sortedSources : sortedSources.slice(0, 5)).map((src: any, idx) => (
                      <button
                        key={src.id || idx}
                        onClick={() => {
                          setIsSourcesExpanded(true);
                          if (src.id) {
                            setSelectedSignalId(src.id);
                          }
                          setTimeout(() => {
                            const el = document.getElementById(`outlook-signal-card-${src.id}`) || document.getElementById(`outlook-signal-card-${idx}`);
                            if (el) {
                              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              el.classList.add('ring-2', 'ring-blue-500', 'bg-blue-50', 'transition-all', 'duration-500');
                              setTimeout(() => {
                                el.classList.remove('ring-2', 'ring-blue-500', 'bg-blue-50');
                              }, 1500);
                            }
                          }, 100);
                        }}
                        className="group inline-flex items-center justify-center px-1.5 h-[17px] bg-zinc-100 border border-zinc-200 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 rounded-[3px] text-[10px] font-semibold text-zinc-700 transition-colors cursor-pointer select-none"
                        title={`Jump to signal ${idx + 1}`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                    {!isReferencesExpanded && sortedSources.length > 5 && (
                      <button
                        onClick={() => setIsReferencesExpanded(true)}
                        className="inline-flex items-center justify-center px-1.5 h-[17px] bg-zinc-100 border border-zinc-200 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 rounded-[3px] text-[10px] font-semibold text-zinc-700 transition-colors cursor-pointer select-none"
                      >
                        +{sortedSources.length - 5} more
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Business Impact bullet segment */}
              <div className="flex flex-col gap-2 mt-2">
                <h3 className="text-[13px] font-semibold tracking-tight text-zinc-800 font-sans">
                  Business Impact
                </h3>
                <div className="bg-[#eef1fe]/60 border border-violet-100 p-4 rounded-[4px] flex flex-col gap-3">
                  {selectedTrend.business_impact.map((bullet, idx) => (
                    <div key={idx} className="flex gap-2.5 items-start">
                      <span className="text-[#2d39d2] text-xs mt-1 shrink-0 select-none">•</span>
                      <p className="text-[13px] leading-relaxed text-zinc-800 font-[350] select-text font-sans" style={{ fontWeight: 350 }}>
                        {bullet}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Signals list (moved from left bottom pane) */}
              <div className="flex flex-col gap-2 border-t border-zinc-100 pt-3.5 mt-1 select-text">
                <div className="flex items-center justify-between select-none">
                  <span className="text-[13px] font-bold text-zinc-700 font-sans">
                    Signals ({isSignalsLoading ? "..." : sortedSources.length})
                  </span>
                  <button 
                    onClick={() => setIsSourcesExpanded(!isSourcesExpanded)}
                    className="flex items-center gap-1.5 text-[13px] font-bold text-[#031d24] hover:opacity-80 cursor-pointer select-none bg-transparent border-none outline-none focus:outline-none transition-transform duration-200"
                  >
                    <span>{isSourcesExpanded ? "Close details" : "View details"}</span>
                    <svg 
                      className={`w-4.5 h-4.5 text-[#031d24] transition-transform duration-200 ${isSourcesExpanded ? "rotate-180" : ""}`} 
                      viewBox="0 0 24 24" 
                      fill="none" 
                      stroke="currentColor" 
                      strokeWidth="3.2" 
                      strokeLinecap="round" 
                      strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                </div>

                {/* List of source tags/pills directly - NO dots, NO categorization as requested, COLLAPSIBLE */}
                {isSourcesExpanded && (
                  <div className="flex flex-col gap-2 mt-1 animate-fade-in">
                    {sortedSources.length === 0 ? (
                      <div className="text-[12px] text-zinc-400 py-4 text-center">
                        No signals associated with this horizon trend.
                      </div>
                    ) : (
                      sortedSources.map((src, index) => {
                      const isSelected = selectedSignalId === src.id;
                      const cat = (src.category || "").toLowerCase();
                      
                      let bgClass = "bg-[#f9f9fb] hover:bg-[#f4f4f5]";
                      let borderClass = isSelected ? "border-zinc-400 ring-2 ring-zinc-400/25 shadow-sm" : "border-zinc-200";
                      
                      if (cat.includes("investment") || cat.includes("capital")) {
                        bgClass = isSelected ? "bg-[#fffbeb]" : "bg-[#fffbeb]/60 hover:bg-[#fffbeb]/80";
                        borderClass = isSelected ? "border-[#f59e0b] ring-2 ring-[#f59e0b]/25 shadow-sm" : "border-[#fef3c7]";
                      } else if (cat.includes("innovation") || cat.includes("research")) {
                        bgClass = isSelected ? "bg-[#f0f9ff]" : "bg-[#f0f9ff]/60 hover:bg-[#f0f9ff]/80";
                        borderClass = isSelected ? "border-[#3b82f6] ring-2 ring-[#3b82f6]/25 shadow-sm" : "border-[#e0f2fe]";
                      }

                      // If selected, use a consistent blueish border for all as seen in some monitor versions
                      if (isSelected) {
                        borderClass = "border-[#3b82f6] ring-2 ring-[#3b82f6]/15 shadow-md";
                      }

                      return (
                        <div 
                          key={src.id || index}
                          id={`outlook-signal-card-${src.id || index}`}
                          ref={(node) => {
                            if (node && index !== undefined) {
                              node.setAttribute('id', `outlook-signal-card-${index}`);
                              if (src.id) node.setAttribute('id', `outlook-signal-card-${src.id}`);
                            }
                          }}
                          onClick={() => setSelectedSignalId(isSelected ? null : src.id)}
                          className={`rounded-[4px] px-3 transition-all text-left cursor-pointer border ${bgClass} ${borderClass} ${isSelected ? 'py-4' : 'py-1.5'}`}
                        >
                          {!isSelected ? (
                            <div className="flex items-center justify-between gap-3 overflow-hidden">
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <span className={`shrink-0 rounded-[3px] py-0.5 px-1.5 text-[8.5px] font-semibold tracking-tight border leading-none ${getCategoryTagClass(src.category)}`}>
                                  {src.category}
                                </span>
                                <h4 className="font-medium text-zinc-900 text-[12px] truncate">
                                  {src.source_name}
                                </h4>
                              </div>
                              <span className="shrink-0 text-zinc-500 font-medium text-[9px] bg-zinc-100/50 rounded-[3px] px-1.5 py-0.5 leading-none select-none">
                                {src.date}
                              </span>
                            </div>
                          ) : (
                            <div className="animate-fade-in flex flex-col gap-3">
                              <div className="flex items-center justify-between">
                                <span className={`rounded-[3px] py-0.5 px-2 text-[9px] font-semibold tracking-tight inline-block font-sans border leading-none ${getCategoryTagClass(src.category)}`}>
                                  {src.category}
                                </span>
                                <span className="text-zinc-500 font-medium text-[9px] bg-[#e8e6df]/50 rounded-[3px] px-1.5 py-0.5 leading-none select-none">
                                  {src.date}
                                </span>
                              </div>

                              <div className="flex flex-col gap-0.5">
                                <h4 className="font-bold text-zinc-900 text-[14px] leading-tight tracking-tight">
                                  {src.source_name}
                                </h4>
                                {src.category === "Patent" && (
                                  <span className="text-zinc-500 text-[10.5px] font-normal">
                                    Undisclosed fintech infra co
                                  </span>
                                )}
                              </div>
                              
                              <p className="text-zinc-800 text-[11px] leading-[1.5] font-normal">
                                {src.category === "Patent" ? (
                                  <><span className="font-bold text-zinc-900">Patent US1085A: </span>{src.details}</>
                                ) : (
                                  src.details
                                )}
                              </p>

                              <div className="flex flex-col bg-white border border-zinc-100 rounded-[4px] px-3 mt-1 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                                <div className="flex items-center justify-between py-1 border-b border-zinc-50">
                                  <span className="text-zinc-600 text-[10.5px]">Published date</span>
                                  <span className="text-zinc-900 text-[10.5px] font-medium">{src.date}</span>
                                </div>
                                <div className="flex items-center justify-between py-1 border-b border-zinc-50">
                                  <span className="text-zinc-600 text-[10.5px]">Organisation</span>
                                  <span className="text-zinc-900 text-[10.5px] font-medium">
                                    {src.organization || (src.category === "Patent" ? "Undisclosed fintech infra co" : "Industry Intelligence")}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between py-1">
                                  <span className="text-zinc-600 text-[10.5px]">Source</span>
                                  <a 
                                    href={src.source_url || "#"} 
                                    target={src.source_url ? "_blank" : undefined}
                                    rel={src.source_url ? "noopener noreferrer" : undefined}
                                    className="text-[#3b82f6] text-[10.5px] font-medium hover:underline flex items-center gap-1"
                                  >
                                    {src.source_url ? "Original article" : (src.category === "Patent" ? "USPTO filing" : "Market Report")}
                                    <Share2 className="w-2.5 h-2.5" />
                                  </a>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                  </div>
                )}
              </div>

              {/* Similar Future Prospects section */}
              {similarFutureProspects.length > 0 && (
                <div className="flex flex-col gap-1.5 mt-4 select-text">
                  <h3 className="text-[12.5px] font-medium tracking-tight text-zinc-900 font-sans select-text">
                    Similar Future Prospects
                  </h3>
                  <div className="flex flex-col gap-1.5 ml-1">
                    {similarFutureProspects.map((prospect, idx) => (
                      <div className="flex items-start gap-2 py-0.5 text-[12px]" key={prospect.id || prospect.open_id || idx}>
                        <CornerDownRight className="w-3 h-3 text-zinc-400 mt-[3px] shrink-0 select-none" />
                        <button
                          type="button"
                          onClick={() => handleOpenSimilar(prospect.open_id || prospect.id)}
                          className="text-left text-zinc-700 hover:text-[#2d39d2] transition-colors leading-normal hover:underline select-text font-normal cursor-pointer font-sans text-[12px] inline-flex items-baseline flex-wrap gap-x-1.5"
                        >
                          <span>{prospect.title}</span>
                          {prospect.date && (
                            <span className="text-[11px] text-zinc-400 font-sans font-normal shrink-0">
                              ({formatSimilarDate(prospect.date)})
                            </span>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Explore Decision Intelligence section */}
              {cardQuestions.length > 0 && (
                <div className="flex flex-col gap-1.5 mt-4 select-text">
                  <h3 className="text-[12.5px] font-medium tracking-tight text-zinc-900 font-sans select-text">
                    Explore Decision Intelligence
                  </h3>
                  <div className="flex flex-col gap-1.5 ml-1">
                    {cardQuestions.map((q, idx) => (
                      <div className="flex items-start gap-2 py-0.5 text-[12px]" key={idx}>
                        <CornerDownRight className="w-3 h-3 text-zinc-400 mt-[3px] shrink-0 select-none" />
                        <button
                          type="button"
                          onClick={() => {
                            if (onSwitchToDecisionIntelligence) {
                              onSwitchToDecisionIntelligence(q, "foreward_outlook", "Forward Outlook", "Forward Outlook");
                            }
                          }}
                          className="text-left text-zinc-700 hover:text-[#2d39d2] transition-colors leading-normal hover:underline select-text font-normal cursor-pointer font-sans text-[12px]"
                        >
                          {q}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
        ) : null}

        {activeTab === "ask_marketgenie" && (
          <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col h-full animate-fade-in text-left">
            {/* Message Feed */}
            <div className="flex-1 flex flex-col gap-3 pr-1 pb-4">
                {chatHistory.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center p-4">
                    <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mb-3">
                      <Sparkles className="w-8 h-8 text-zinc-400" />
                    </div>
                    <p className="text-sm text-zinc-500 font-medium">Ask MarketGenie About {selectedTrend?.title || "Trend"}</p>
                    <p className="text-xs text-zinc-400 mt-1">Query potential compliance, integration, and strategy timelines.</p>
                  </div>
                ) : (
                  chatHistory.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col max-w-[85%] rounded-[8px] p-3 text-[12.5px] leading-relaxed ${
                        msg.role === "user"
                          ? "bg-zinc-100 text-zinc-800 self-end rounded-br-none"
                          : "bg-violet-50 text-zinc-800 border border-violet-100 self-start rounded-bl-none"
                      }`}
                    >
                      {msg.role === "user" ? (
                        <p className="font-sans whitespace-pre-wrap">{msg.text}</p>
                      ) : (
                        <MarketGenieMarkdown content={msg.text} />
                      )}
                      <ChatSources sources={msg.sources || []} />
                    </div>
                  ))
                )}
                {chatLoading && (
                  <div className="bg-violet-50 text-zinc-800 border border-violet-100 self-start rounded-[8px] rounded-bl-none p-3 max-w-[85%] flex items-center gap-2">
                    <Loader2 className="w-4 h-4 text-[#2d39d2] animate-spin" />
                    <span className="text-[11.5px] text-zinc-500 font-medium font-sans">MarketGenie is researching...</span>
                  </div>
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Chat Suggestions */}
              {chatHistory.length === 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3 select-none">
                  {[
                    `Timeline for ${selectedTrend?.title || "trend"}`,
                    `Regional risks of ${selectedTrend?.title || "trend"}`,
                    `Competitors using ${selectedTrend?.title || "trend"}`
                  ].map((s, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleChatSend(s)}
                      className="text-[11px] bg-zinc-50 hover:bg-zinc-100 text-zinc-600 border border-zinc-200 px-2 py-1 rounded-[4px] transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {/* Input Area */}
              <div className="flex items-center gap-1.5 pt-2 border-t border-zinc-100 select-none">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleChatSend(chatInput)}
                  placeholder={`Ask MarketGenie about ${selectedTrend?.title || "this trend"}...`}
                  className="flex-1 bg-zinc-50 border border-zinc-200 rounded-[4px] px-3 py-1.5 text-xs outline-none focus:border-zinc-300 focus:bg-white text-zinc-800"
                />
                <button
                  onClick={() => handleChatSend(chatInput)}
                  className="p-1.5 bg-[#2d39d2] hover:bg-[#242ea8] text-white rounded-[4px] transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
        )}

        {activeTab === "bookmarks" && (
          <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col gap-3 animate-fade-in text-left bg-[#fafafa]">
            <h2 className="text-[13px] font-bold text-zinc-900 tracking-tight">Bookmarked Strategic Horizons</h2>
              
              {Object.keys(isBookmarked).length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Bookmark className="w-8 h-8 text-zinc-200 mb-2" />
                  <p className="text-xs text-zinc-400 font-medium">No bookmarked outlook items yet.</p>
                  <p className="text-[11px] text-zinc-300 mt-0.5 max-w-[200px] leading-normal">
                    Click the bookmark icon in the Insights panel to save crucial market trends.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {Object.keys(isBookmarked).map(bId => {
                    const trend = trends.find(t => t.id === bId) || RADAR_TRENDS.find(t => t.id === bId);
                    if (!trend) return null;
                    return (
                      <div
                        key={trend.id}
                        onClick={() => {
                          setSelectedTrendId(trend.id);
                          setActiveTab("insights");
                        }}
                        className={`p-3 border rounded-[4px] cursor-pointer transition-all ${
                          selectedTrendId === trend.id
                            ? "bg-amber-50/40 border-[#3b82f6] ring-2 ring-[#3b82f6]/15 shadow-md"
                            : "bg-white border-zinc-200 hover:border-zinc-300 hover:shadow-sm"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">
                            {trend.sector} • {trend.term}
                          </span>
                          <span className="text-[10px] text-zinc-500 font-medium">
                            {trend.impact_level} Impact
                          </span>
                        </div>
                        <h3 className="text-xs font-bold text-zinc-800">{trend.title}</h3>
                        <p className="text-[11px] text-zinc-500 line-clamp-2 mt-1 leading-normal">
                          {trend.summary}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
          </div>
        )}
      </div>
          )}
          {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 pointer-events-none">
          <div className="bg-zinc-900 text-white text-[12px] px-4 py-2 rounded-full shadow-2xl flex items-center gap-3 pointer-events-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
            <span>{toastMessage}</span>
            {lastHiddenTrend && (
              <button 
                onClick={async (e) => {
                  e.stopPropagation();
                  if (!lastHiddenTrend || !clientId || !userId) return;
                  try {
                    const { error } = await supabase
                      .from("hidden_articles")
                      .delete()
                      .eq("client_id", clientId)
                      .eq("user_id", userId)
                      .eq("trend_cluster_id", lastHiddenTrend.id);
                    if (error) throw error;
                    
                    setHiddenIds(prev => {
                      const next = { ...prev };
                      delete next[lastHiddenTrend.id];
                      return next;
                    });
                    setLastHiddenTrend(null);
                    setToastMessage(null);
                  } catch (err) {
                    console.error("Error undoing hide:", err);
                  }
                }}
                className="flex items-center gap-1.5 text-violet-300 hover:text-violet-200 font-bold transition-colors"
              >
                <CornerDownLeft className="w-3 h-3" />
                UNDO
              </button>
            )}
            {!lastHiddenTrend && (
              <button onClick={() => setToastMessage(null)} className="opacity-50 hover:opacity-100 transition-opacity">
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Note & Bookmark WYSIWYG Modal */}
      {selectedTrend && (
        <NoteModal
          isOpen={isNoteModalOpen}
          onClose={() => setIsNoteModalOpen(false)}
          title={selectedTrend.title}
          initialContent={localStorage.getItem(`note_forward_outlook_${selectedTrend.id}`) || ""}
          onSave={async (contentHtml) => {
            if (!selectedTrend) return;
            try {
              if (contentHtml && contentHtml.trim()) {
                localStorage.setItem(`note_forward_outlook_${selectedTrend.id}`, contentHtml);
              } else {
                localStorage.removeItem(`note_forward_outlook_${selectedTrend.id}`);
              }

              if (clientId && userId && !isBookmarked[selectedTrend.id]) {
                const { error } = await supabase
                  .from("bookmarks")
                  .insert([
                    {
                      client_id: clientId,
                      user_id: userId,
                      trend_cluster_id: selectedTrend.id
                    }
                  ]);
                if (!error) {
                  setIsBookmarked(prev => ({ ...prev, [selectedTrend.id]: true }));
                  await fetchBookmarks();
                  window.dispatchEvent(new CustomEvent("bookmarks-updated"));
                }
              }
              triggerToast(`Saved notes & bookmark for ${selectedTrend.title}`);
            } catch (err: any) {
              console.error("Error saving note:", err);
              triggerToast("Saved note locally");
            }
          }}
        />
      )}

    </div>
  );
}