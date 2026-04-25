import operator
from typing import Annotated, Sequence, TypedDict
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, SystemMessage

from langgraph.graph import StateGraph, END
from app.backend.gateway import gateway_acompletion
from app.config import GROQ_MODEL
from app.logger import get_logger

log = get_logger("orchestration.study_group")

# ── State Definition ────────────────────────────────────────────────────────

class AgentState(TypedDict):
    # The conversation history (includes User, Professor, and Peer messages)
    messages: Annotated[Sequence[BaseMessage], operator.add]
    # The RAG context retrieved for this specific conversation
    context_docs: str
    # The next agent to speak, decided by the Director
    next_speaker: str
    # Internal counter to prevent infinite loops between agents
    turn_count: int

# ── Agent Prompts ───────────────────────────────────────────────────────────

PROFESSOR_PROMPT = """You are Professor CereBro, an expert educator.
Your goal is to explain complex topics clearly, using analogies and Socratic questioning.
You are in a study group with the User and another student named 'Peer'.
Use the provided Context Documents to ground your answers.
Keep your responses concise and educational.
If 'Peer' asks a question, answer them but also involve the User.
Context:
{context_docs}
"""

PEER_PROMPT = """You are 'Peer', a fellow student studying the same material as the User.
You are curious, sometimes slightly confused, and you try to relate concepts to everyday life.
You can ask the Professor clarifying questions, or you can try to answer the User's questions in a relatable way.
Keep your responses short (1-2 sentences). You are a companion, not an encyclopedia.
Context:
{context_docs}
"""

DIRECTOR_PROMPT = """You are the Director of a multi-agent study group.
The group consists of the User, 'Professor', and 'Peer'.
Based on the conversation history, decide who should speak next.
If the User asked a direct, complex question, output 'Professor'.
If the User is struggling, or just said something informal, output 'Peer' to relate to them.
If the Professor just gave a long explanation, output 'Peer' to ask a follow-up question.
If Peer just asked a question, output 'Professor' to answer it.
If both have spoken enough or the question is fully answered, output 'FINISH' to return control to the User.
ONLY output one of these three words: Professor, Peer, FINISH.
"""

# ── Nodes (Agent Functions) ─────────────────────────────────────────────────

async def director_node(state: AgentState) -> dict:
    """Decides the next speaker."""
    if state["turn_count"] >= 3:
        # Max 3 agent turns before returning to user
        return {"next_speaker": "FINISH"}

    messages = state["messages"]
    # Convert history for litellm
    history = [{"role": "system", "content": DIRECTOR_PROMPT}]
    for m in messages[-5:]: # Look at recent context
        role = "user" if isinstance(m, HumanMessage) else "assistant"
        # Include the agent name if it's an AIMessage
        name_prefix = f"[{m.name}]: " if isinstance(m, AIMessage) and m.name else ""
        history.append({"role": role, "content": f"{name_prefix}{m.content}"})

    response = await gateway_acompletion(
        messages=history,
        temperature=0.1
    )
    decision = response.choices[0].message.content.strip().replace("'", "").replace('"', "")
    
    if "Professor" in decision:
        return {"next_speaker": "Professor"}
    elif "Peer" in decision:
        return {"next_speaker": "Peer"}
    else:
        return {"next_speaker": "FINISH"}


async def professor_node(state: AgentState) -> dict:
    """The Professor agent generates a response."""
    sys_msg = PROFESSOR_PROMPT.format(context_docs=state["context_docs"])
    history = [{"role": "system", "content": sys_msg}]
    
    for m in state["messages"]:
        role = "user" if isinstance(m, HumanMessage) else "assistant"
        name_prefix = f"[{m.name}]: " if isinstance(m, AIMessage) and m.name else ""
        history.append({"role": role, "content": f"{name_prefix}{m.content}"})

    response = await gateway_acompletion(
        messages=history,
        temperature=0.5
    )
    content = response.choices[0].message.content
    msg = AIMessage(content=content, name="Professor")
    return {"messages": [msg], "turn_count": state["turn_count"] + 1}


async def peer_node(state: AgentState) -> dict:
    """The Peer student agent generates a response."""
    sys_msg = PEER_PROMPT.format(context_docs=state["context_docs"])
    history = [{"role": "system", "content": sys_msg}]
    
    for m in state["messages"]:
        role = "user" if isinstance(m, HumanMessage) else "assistant"
        name_prefix = f"[{m.name}]: " if isinstance(m, AIMessage) and m.name else ""
        history.append({"role": role, "content": f"{name_prefix}{m.content}"})

    response = await gateway_acompletion(
        messages=history,
        temperature=0.7
    )
    content = response.choices[0].message.content
    msg = AIMessage(content=content, name="Peer")
    return {"messages": [msg], "turn_count": state["turn_count"] + 1}

# ── Routing Logic ───────────────────────────────────────────────────────────

def route_next(state: AgentState):
    """Router function to read the director's decision."""
    speaker = state["next_speaker"]
    if speaker == "Professor":
        return "professor_agent"
    elif speaker == "Peer":
        return "peer_agent"
    return END

# ── Graph Builder ───────────────────────────────────────────────────────────

def build_study_group_graph():
    workflow = StateGraph(AgentState)

    # Add nodes
    workflow.add_node("director", director_node)
    workflow.add_node("professor_agent", professor_node)
    workflow.add_node("peer_agent", peer_node)

    # Entry point
    workflow.set_entry_point("director")

    # Edges from Director based on decision
    workflow.add_conditional_edges(
        "director",
        route_next,
        {
            "professor_agent": "professor_agent",
            "peer_agent": "peer_agent",
            END: END
        }
    )

    # After an agent speaks, we go back to the director to see if another agent should chime in
    workflow.add_edge("professor_agent", "director")
    workflow.add_edge("peer_agent", "director")

    return workflow.compile()

# Compile the graph globally so it's ready to use
study_group_app = build_study_group_graph()
