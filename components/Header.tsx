import { useRouter } from "next/navigation";
import { Menu, Leaf, User, ChevronDown, LogIn, ChevronLeft, Home } from "lucide-react";
import { useMediaQuery } from "@/hook/useMediaQuerty";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// ... (other imports)

export default function Header({ onMenuClick }: HeaderProps) {
  const router = useRouter();
  const [provider, setProvider] = useState<IProvider | null>(null);
  // ... (state)

  // ... (inside return)
  {/* Left - Menu & Logo */ }
  <div className="flex items-center gap-3">
    <Button variant="ghost" size="icon" onClick={() => router.back()} className="mr-2">
      <ChevronLeft className="h-6 w-6" />
    </Button>
    <Link href="/" className="flex items-center gap-2 mr-4">
      <Home className="h-6 w-6" />
    </Link>

    <Button variant="ghost" size="icon" onClick={onMenuClick}>
      <Menu className="h-6 w-6" />
    </Button>

    <Link href="/" className="flex items-center gap-2 hidden md:flex">
      <Leaf className="text-green-500 h-6 w-6" />
      <span className="font-bold text-lg">WasteVisionX</span>
    </Link>
  </div>

  {/* Right - Login / User Menu */ }
  <div className="flex items-center gap-4">
    {!loggedIn ? (
      <Button onClick={login} className="bg-green-600 hover:bg-green-700 text-white">
        Login <LogIn className="ml-2 h-4 w-4" />
      </Button>
    ) : (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="flex items-center gap-2">
            <User className="h-5 w-5" />
            {userInfo?.name}
            <ChevronDown className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent>
          <DropdownMenuItem disabled>{userInfo?.email}</DropdownMenuItem>
          <DropdownMenuItem onClick={logout}>Logout</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )}
  </div>
      </div >
    </header >
  );
}