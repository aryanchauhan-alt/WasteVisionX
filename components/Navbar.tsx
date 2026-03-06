"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Leaf, User, ChevronDown, LogIn, Loader } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
// Correct imports for Web3Auth
import { Web3Auth } from "@web3auth/modal";
import { CHAIN_NAMESPACES, IProvider } from "@web3auth/base";
import { EthereumPrivateKeyProvider } from "@web3auth/ethereum-provider";

const clientId = process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID || "test-client-id";

const chainConfig = {
    chainNamespace: CHAIN_NAMESPACES.EIP155,
    chainId: "0xaa36a7",
    rpcTarget: process.env.NEXT_PUBLIC_RPC_URL || "https://rpc.ankr.com/eth_sepolia",
    displayName: "Sepolia Testnet",
    blockExplorer: "https://sepolia.etherscan.io",
    ticker: "ETH",
    tickerName: "Ethereum",
};

const privateKeyProvider = new EthereumPrivateKeyProvider({ config: { chainConfig } });

interface UserInfo {
    email: string;
    name: string;
}

export default function Navbar() {
    const [scrolled, setScrolled] = useState(false);
    const [web3AuthInstance, setWeb3AuthInstance] = useState<Web3Auth | null>(null);
    // const [provider, setProvider] = useState<IProvider | null>(null);
    const [loggedIn, setLoggedIn] = useState(false);
    const [loading, setLoading] = useState(true);
    const [userInfo, setUserInfo] = useState<UserInfo | null>(null);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 50);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        const init = async () => {
            try {
                const web3auth = new Web3Auth({
                    clientId,
                    web3AuthNetwork: "sapphire_devnet",
                    privateKeyProvider,
                });

                await web3auth.initModal();
                setWeb3AuthInstance(web3auth);

                if (web3auth.provider) {
                    // setProvider(web3auth.provider);
                    const user = await web3auth.getUserInfo();
                    const email = user.email || "unknown@example.com";
                    setUserInfo({
                        email: email,
                        name: user.name || "Anonymous User",
                    });
                    setLoggedIn(true);
                    localStorage.setItem('userEmail', email); // Persist for other pages
                }
            } catch (error) {
                console.error("Web3Auth init failed:", error);
            } finally {
                setLoading(false);
            }
        };
        init();
    }, []);

    const login = async () => {
        if (!web3AuthInstance) return;
        try {
            // const web3Provider = await web3AuthInstance.connect();
            await web3AuthInstance.connect(); // just connect
            // setProvider(web3Provider);
            const user = await web3AuthInstance.getUserInfo();
            const email = user.email || "unknown@example.com";
            setUserInfo({
                email: email,
                name: user.name || "Anonymous User",
            });
            setLoggedIn(true);
            localStorage.setItem('userEmail', email); // Persist
        } catch (error) {
            console.error("Login failed:", error);
        }
    };

    const logout = async () => {
        if (!web3AuthInstance) return;
        await web3AuthInstance.logout();
        // setProvider(null);
        setLoggedIn(false);
        setUserInfo(null);
        localStorage.removeItem('userEmail'); // Clear
    };

    return (
        <header className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled ? 'bg-[#1a2e1a]/95 backdrop-blur-md py-4 shadow-lg border-b border-[#f0e6d2]/10' : 'bg-transparent py-6'}`}>
            <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
                <Link href="/" className="flex items-center gap-2 group">
                    <Leaf className="h-8 w-8 text-[#f0e6d2] group-hover:rotate-12 transition-transform" />
                    <span className="text-2xl font-bold tracking-tighter text-[#1a2e1a] bg-[#f0e6d2] px-2 py-1 rounded-md transform -skew-x-12">WasteVisionX</span>
                </Link>

                <nav className="hidden md:flex gap-8 text-sm font-bold tracking-widest text-[#f0e6d2]/80 uppercase items-center">
                    {/* Smart Waste Dropdown */}
                    <DropdownMenu>
                        <DropdownMenuTrigger className="flex items-center gap-1 hover:text-white transition-colors focus:outline-none uppercase tracking-widest text-[#f0e6d2]/80 font-bold text-sm">
                            Smart Waste <ChevronDown className="h-3 w-3" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="bg-[#1a2e1a] border-[#f0e6d2]/20 text-[#f0e6d2] mt-2 backdrop-blur-md shadow-xl">
                            <DropdownMenuItem asChild className="focus:bg-[#f0e6d2]/10 cursor-pointer hover:text-white p-3 font-medium">
                                <Link href="/segregate">AI Scanner & Detect</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild className="focus:bg-[#f0e6d2]/10 cursor-pointer hover:text-white p-3 font-medium">
                                <Link href="/report">Report Incident</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild className="focus:bg-[#f0e6d2]/10 cursor-pointer hover:text-white p-3 font-medium">
                                <Link href="/collect">Collection Map</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild className="focus:bg-[#f0e6d2]/10 cursor-pointer hover:text-white p-3 font-medium">
                                <Link href="/leaderboard">Leaderboard</Link>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>

                    {/* Climate Twin Link */}
                    <Link
                        href="/climate"
                        className="text-[#f0e6d2] hover:text-[#4ade80] transition-colors flex items-center gap-2 border border-[#f0e6d2]/30 px-3 py-1 rounded-full hover:border-[#4ade80]/50 hover:bg-[#4ade80]/10"
                    >
                        <span className="w-2 h-2 rounded-full bg-[#4ade80] animate-pulse"></span>
                        Climate Twin
                    </Link>

                    {/* Truth Scanner Link */}
                    <Link
                        href="/scanner"
                        className="text-[#f0e6d2] hover:text-[#3b82f6] transition-colors flex items-center gap-2 border border-[#f0e6d2]/30 px-3 py-1 rounded-full hover:border-[#3b82f6]/50 hover:bg-[#3b82f6]/10"
                    >
                        <span className="w-2 h-2 rounded-full bg-[#3b82f6] animate-pulse"></span>
                        Truth Scanner
                    </Link>
                </nav>

                <div className="flex items-center gap-4">
                    {loading ? (
                        <Loader className="animate-spin h-5 w-5 text-[#f0e6d2]" />
                    ) : !loggedIn ? (
                        <button
                            onClick={login}
                            className="text-sm font-bold text-[#f0e6d2] hover:text-white transition-colors tracking-wide uppercase flex items-center gap-2"
                        >
                            Login <LogIn className="h-4 w-4" />
                        </button>
                    ) : (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="flex items-center gap-2 text-[#f0e6d2] hover:text-white hover:bg-white/10 rounded-full px-4">
                                    <User className="h-5 w-5" />
                                    <span className="max-w-[100px] truncate">{userInfo?.name}</span>
                                    <ChevronDown className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="bg-[#1a2e1a] border-[#f0e6d2]/20 text-[#f0e6d2]">
                                <DropdownMenuItem disabled className="opacity-70">{userInfo?.email}</DropdownMenuItem>
                                <DropdownMenuItem onClick={logout} className="hover:bg-red-900/50 cursor-pointer text-red-300 focus:text-red-200 focus:bg-red-900/50">Logout</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}

                    <Link href="/segregate">
                        <Button className="bg-[#f0e6d2] text-[#1a2e1a] rounded-full px-6 py-5 hover:bg-white hover:scale-105 transition-all font-bold shadow-[0_0_15px_rgba(240,230,210,0.4)] border border-transparent hover:border-[#f0e6d2] hover:shadow-[0_0_25px_rgba(240,230,210,0.6)]">
                            Scan Waste
                        </Button>
                    </Link>
                </div>
            </div>
        </header>
    );
}
