import httpx
import streamlit as st

st.set_page_config(page_title='Document RAG',layout='wide')
st.title('Document RAG — Sonoravell Studio')
st.caption('Ask questions about indexed documents and inspect retrieved evidence.')
question = st.text_area('Question')
k = st.slider('Retrieved chunks',1,10,5)
mode = st.radio('Mode',['Compare with and without RAG','RAG answer','Retrieval only'])
if st.button('Run',disabled=not question.strip()):
    route = {'Compare with and without RAG':'compare','RAG answer':'ask','Retrieval only':'retrieve'}[mode]
    try:
        with st.spinner('Processing question…'):
            response = httpx.post(f'http://127.0.0.1:8000/{route}',json={'question':question,'k':k},timeout=180)
            response.raise_for_status()
            data = response.json()
        if route == 'compare':
            a,b=st.columns(2)
            with a:
                st.subheader('Without RAG'); st.write(data['without_rag'])
            with b:
                st.subheader('With RAG'); st.write(data['with_rag'])
        elif route == 'ask':
            st.subheader('Grounded answer'); st.write(data['answer'])
        chunks = data if route == 'retrieve' else data['retrieved_chunks']
        st.subheader('Retrieved evidence')
        for i,r in enumerate(chunks,1):
            with st.expander(f'[{i}] {r["source"]} | Chunk {r["chunk"]} | Distance {r["distance"]:.3f}'):
                st.text(r['text'])
    except Exception as exc:
        st.error(f'Could not complete request: {exc}')
