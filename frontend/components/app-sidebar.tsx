import { useEffect, useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { HugeiconsIcon } from "@hugeicons/react"
import { Delete02Icon } from "@hugeicons/core-free-icons";

interface Conversation {
  id: string;
  title?: string;
  agent: string;
  created_at: string;
}

export function AppSidebar({ 
  currentSessionId, 
  onSelectSession
}: { 
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
}) {
  const [conversations, setConversations] = useState<Conversation[]>([]);

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const res = await fetch("/api/conversations");
        if (res.ok) {
          const data = await res.json();
          setConversations(data);
        }
      } catch (err) {
        console.error("Failed to fetch conversations", err);
      }
    };

    fetchConversations();

    const interval = setInterval(fetchConversations, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Sidebar>
      <SidebarHeader className="h-14 flex items-center px-4 border-b">
        <h2 className="font-semibold tracking-tight text-lg">AI Cluster</h2>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Recent Sessions</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {conversations.map((conv) => (
                <SidebarMenuItem key={conv.id}>
                  <div className="group flex w-full items-center gap-1">
                    <SidebarMenuButton 
                      isActive={currentSessionId === conv.id}
                      onClick={() => onSelectSession(conv.id)}
                      className="flex-1"
                    >
                      <span className="truncate">
                        {conv.title || `Session ${conv.id.substring(0, 8)}`}
                      </span>
                    </SidebarMenuButton>
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        try {
                          const res = await fetch(`/api/conversations/${conv.id}`, {
                            method: "DELETE",
                          });
                          if (res.ok) {
                            setConversations((prev) => prev.filter((c) => c.id !== conv.id));
                            // If deleted session was active, create a new one
                            if (currentSessionId === conv.id) {
                              const initRes = await fetch("/api/conversations", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ agent: "orchestrator" }),
                              });
                              const data = await initRes.json();
                              onSelectSession(data.id);
                            }
                          }
                        } catch (err) {
                          console.error("Failed to delete conversation", err);
                        }
                      }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-destructive/10 hover:text-destructive rounded text-muted-foreground"
                      title="Delete session"
                    >
                      <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} className="size-3.5" />
                    </button>
                  </div>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
